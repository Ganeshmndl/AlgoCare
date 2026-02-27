import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";
import {
  broadcastPulse,
  emitDoctorUpdate,
  emitQueueUpdate,
} from "../socket/index.js";
import { doctorCard } from "../repositories/doctorRepo.js";
import {
  countAvailableBeds,
  getActiveDoctorsCount,
  getAverageWaitTime,
} from "../repositories/resourceRepo.js";
import { computeMovingAverageETA } from "../services/queueEngine.js";

export async function getProfile(req, res) {
  const id = req.user?.sub;
  const doc = await Doctor.findOne({ user: id })
    .populate("user", "email name role")
    .lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  res.json(doc);
}

export async function updateProfile(req, res) {
  const id = req.user?.sub;
  const {
    department,
    specialty,
    education,
    educationItems,
    workingHours,
    available,
    room,
    unit,
    currentToken,
    opdFee,
    appointmentFee,
    defaultDailyOpdCap,
  } = req.body;
  await Doctor.findOneAndUpdate(
    { user: id },
    {
      department,
      specialty,
      education,
      educationItems,
      workingHours,
      available,
      room,
      unit,
      ...(typeof currentToken !== "undefined" ? { currentToken } : {}),
      ...(typeof opdFee !== "undefined" ? { opdFee } : {}),
      ...(typeof appointmentFee !== "undefined" ? { appointmentFee } : {}),
      ...(typeof defaultDailyOpdCap !== "undefined"
        ? { defaultDailyOpdCap }
        : {}),
    },
    { new: true },
  );
  const doc = await Doctor.findOne({ user: id })
    .populate("user", "email name role")
    .lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  try {
    const pulse = {
      activeDoctors: await getActiveDoctorsCount(),
      availableBeds: await countAvailableBeds(),
      avgWaitMin: await getAverageWaitTime(),
    };
    broadcastPulse(pulse);
    try {
      const card = await doctorCard(doc._id.toString());
      if (card) emitDoctorUpdate(card);
      // also push a fresh queue snapshot so doctor detail pages update immediately
      try {
        const data = await computeMovingAverageETA(doc._id.toString());
        emitQueueUpdate(doc._id.toString(), data);
      } catch {}
    } catch {}
  } catch {}
  res.json(doc);
}

export async function getOpdCapacity(req, res) {
  const id = req.user?.sub;
  const doc = await Doctor.findOne({ user: id })
    .select("defaultDailyOpdCap weeklyOpdCap")
    .lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  res.json({
    defaultDailyOpdCap: doc.defaultDailyOpdCap || 20,
    weeklyOpdCap: doc.weeklyOpdCap || [],
  });
}

export async function setOpdCapacity(req, res) {
  const id = req.user?.sub;
  const { defaultDailyOpdCap, days } = req.body; // days: [{ date: 'YYYY-MM-DD', cap: Number }]
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const updates = [];
  if (Array.isArray(days)) {
    for (const d of days) {
      if (!d?.date || typeof d?.cap !== "number") continue;
      const dt = new Date(d.date);
      dt.setHours(0, 0, 0, 0);
      // Only allow editing for dates after today
      if (dt <= now) continue;
      updates.push({ date: dt, cap: Math.max(0, Math.round(d.cap)) });
    }
  }
  const setOps = {};
  if (typeof defaultDailyOpdCap === "number")
    setOps.defaultDailyOpdCap = Math.max(0, Math.round(defaultDailyOpdCap));
  if (updates.length) setOps.weeklyOpdCap = updates;
  const doc = await Doctor.findOneAndUpdate({ user: id }, setOps, { new: true })
    .select("defaultDailyOpdCap weeklyOpdCap _id")
    .lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  try {
    const card = await (
      await import("../repositories/doctorRepo.js")
    ).doctorCard(doc._id.toString());
    const { emitDoctorUpdate } = await import("../socket/index.js");
    if (card) emitDoctorUpdate(card);
  } catch {}
  res.json({
    ok: true,
    defaultDailyOpdCap: doc.defaultDailyOpdCap,
    weeklyOpdCap: doc.weeklyOpdCap,
  });
}

export async function getSlots(req, res) {
  const id = req.user?.sub;
  const doc = await Doctor.findOne({ user: id }).select("slots").lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  res.json(doc.slots || []);
}

export async function createSlot(req, res) {
  const id = req.user?.sub;
  const {
    date,
    start,
    end,
    bulk,
    interval = 20,
    recurring,
    weekdays = [],
    rangeStart,
    rangeEnd,
  } = req.body;
  const doc = await Doctor.findOne({ user: id }).select("slots").lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  const toMin = (t) => {
    const [hh, mm] = (t || "").split(":").map(Number);
    return (hh || 0) * 60 + (mm || 0);
  };
  const s1 = toMin(start);
  const e1 = toMin(end);
  if (!start || !end || e1 <= s1)
    return res.status(400).json({ error: "Invalid time range" });
  // Helper to build steps for a given day window
  const buildSteps = (intv) => {
    const steps = [];
    for (let t = s1; t + intv <= e1; t += intv) {
      const st = `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
      const en = `${String(Math.floor((t + intv) / 60)).padStart(2, "0")}:${String((t + intv) % 60).padStart(2, "0")}`;
      steps.push({ start: st, end: en });
    }
    return steps;
  };
  // Recurring weekly generation across a date range
  if (
    recurring &&
    Array.isArray(weekdays) &&
    weekdays.length &&
    rangeStart &&
    rangeEnd
  ) {
    const from = new Date(rangeStart);
    const to = new Date(rangeEnd);
    if (!(from <= to))
      return res.status(400).json({ error: "Invalid date range" });
    const existingByDay = (doc.slots || []).reduce((acc, sl) => {
      const key = new Date(sl.date).toDateString();
      (acc[key] ||= []).push(sl);
      return acc;
    }, {});
    const toPush = [];
    for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
      const dayIdx = d.getDay(); // 0-6
      if (!weekdays.includes(dayIdx)) continue;
      const key = d.toDateString();
      const ex = existingByDay[key] || [];
      const steps = buildSteps(interval);
      for (const st of steps) {
        const s = toMin(st.start),
          e = toMin(st.end);
        const conflict =
          ex.some((sl) => {
            const s2 = toMin(sl.start),
              e2 = toMin(sl.end);
            return Math.max(s, s2) < Math.min(e, e2);
          }) ||
          toPush.some(
            (p) =>
              p.date.toDateString() === key &&
              Math.max(s, toMin(p.start)) < Math.min(e, toMin(p.end)),
          );
        if (!conflict) {
          toPush.push({
            date: new Date(d),
            start: st.start,
            end: st.end,
            booked: false,
          });
        }
      }
    }
    if (toPush.length === 0)
      return res
        .status(400)
        .json({ error: "No non-conflicting recurring slots to add" });
    const update = await Doctor.findOneAndUpdate(
      { user: id },
      { $push: { slots: { $each: toPush } } },
      { new: true },
    )
      .select("slots")
      .lean();
    try {
      const { emitSlotsUpdate } = await import("../socket/index.js");
      emitSlotsUpdate(doc._id.toString());
    } catch {}
    return res.status(201).json(update.slots);
  }
  // Single-day generation (bulk or single)
  const dayStr = new Date(date).toDateString();
  const existing = (doc.slots || []).filter(
    (sl) => new Date(sl.date).toDateString() === dayStr,
  );
  if (bulk) {
    const steps = buildSteps(interval);
    const nonConflict = steps.filter(({ start: ss, end: ee }) => {
      const s = toMin(ss),
        e = toMin(ee);
      return !existing.some((sl) => {
        const s2 = toMin(sl.start),
          e2 = toMin(sl.end);
        return Math.max(s, s2) < Math.min(e, e2);
      });
    });
    if (nonConflict.length === 0)
      return res
        .status(400)
        .json({ error: "All generated slots conflict with existing ones" });
    const update = await Doctor.findOneAndUpdate(
      { user: id },
      {
        $push: {
          slots: {
            $each: nonConflict.map((s) => ({
              date: new Date(date),
              start: s.start,
              end: s.end,
              booked: false,
            })),
          },
        },
      },
      { new: true },
    )
      .select("slots")
      .lean();
    return res.status(201).json(update.slots);
  } else {
    const conflict = existing.some((sl) => {
      const s2 = toMin(sl.start),
        e2 = toMin(sl.end);
      return Math.max(s1, s2) < Math.min(e1, e2);
    });
    if (conflict)
      return res
        .status(400)
        .json({ error: "Time range overlaps existing slot" });
    const update = await Doctor.findOneAndUpdate(
      { user: id },
      { $push: { slots: { date: new Date(date), start, end, booked: false } } },
      { new: true },
    )
      .select("slots")
      .lean();
    try {
      const { emitSlotsUpdate } = await import("../socket/index.js");
      emitSlotsUpdate(doc._id.toString());
    } catch {}
    return res.status(201).json(update.slots);
  }
}

export async function deleteSlot(req, res) {
  const id = req.user?.sub;
  const { slotId } = req.params;
  const update = await Doctor.findOneAndUpdate(
    { user: id },
    { $pull: { slots: { _id: slotId } } },
    { new: true },
  )
    .select("slots")
    .lean();
  if (!update) return res.status(404).json({ error: "Profile not found" });
  try {
    const { emitSlotsUpdate } = await import("../socket/index.js");
    const d = await Doctor.findOne({ user: id }).select("_id").lean();
    if (d) emitSlotsUpdate(d._id.toString());
  } catch {}
  res.json(update.slots);
}

export async function getMyAppointments(req, res) {
  const id = req.user?.sub;
  const doc = await Doctor.findOne({ user: id }).select("_id").lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  const { status, day } = req.query;
  const q = { doctor: doc._id };
  if (status) q.status = status;
  if (day === "today") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    q.createdAt = { $gte: start, $lte: end };
  }
  const sort = status === "completed" ? { endedAt: -1 } : { token: 1 };
  const items = await Appointment.find(q).sort(sort).lean();
  const shaped = items.map((a) => ({
    ...a,
    rx: {
      meds: a.rxMeds || "",
      dosage: a.rxDosage || "",
      duration: a.rxDuration || "",
      notes: a.rxNotes || "",
    },
  }));
  res.json(shaped);
}

export async function cancelMyAppointment(req, res) {
  const id = req.user?.sub;
  const { appointmentId } = req.params;
  const doc = await Doctor.findOne({ user: id }).select("_id").lean();
  if (!doc) return res.status(404).json({ error: "Profile not found" });
  const appt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, doctor: doc._id, status: "queued" },
    { status: "cancelled" },
    { new: true },
  ).lean();
  if (!appt)
    return res
      .status(400)
      .json({ error: "Only queued appointments can be cancelled" });
  try {
    const data = await computeMovingAverageETA(doc._id.toString());
    emitQueueUpdate(doc._id.toString(), data);
    const card = await doctorCard(doc._id.toString());
    if (card) emitDoctorUpdate(card);
  } catch {}
  res.json({ canceled: true, appointmentId });
}
