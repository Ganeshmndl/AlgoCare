import Doctor from "../models/Doctor.js";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import { getLastCompletedDurations } from "./appointmentRepo.js";

function capForDate(doc, date = new Date()) {
  const d0 = new Date(date);
  d0.setHours(0, 0, 0, 0);
  const plan = (doc.weeklyOpdCap || []).find(
    (p) => new Date(p.date).getTime() === d0.getTime(),
  );
  return typeof plan?.cap === "number"
    ? plan.cap
    : doc.defaultDailyOpdCap || 20;
}

async function countOpdForDate(doctorId, date = new Date()) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  // Count all OPD appointments created today excluding cancelled
  return Appointment.countDocuments({
    doctor: doctorId,
    createdAt: { $gte: start, $lte: end },
    status: { $ne: "cancelled" },
    priceType: "opd",
  });
}

export async function listDoctorsWithQueue() {
  const docs = await Doctor.find().populate("user", "name email").lean();
  const result = [];
  for (const d of docs) {
    const queued = await Appointment.countDocuments({
      doctor: d._id,
      status: { $in: ["queued", "in_progress"] },
    });
    const emergencies = await Appointment.countDocuments({
      doctor: d._id,
      status: { $in: ["queued", "in_progress"] },
      priority: "emergency",
    });
    const lastDur = await getLastCompletedDurations(d._id, 5);
    const T = lastDur.length
      ? Math.round(lastDur.reduce((a, b) => a + b, 0) / lastDur.length)
      : 10;
    const cap = capForDate(d);
    const used = await countOpdForDate(d._id);
    const remaining = Math.max(0, cap - used);
    result.push({
      id: d._id.toString(),
      name: d.user?.name || "",
      email: d.user?.email || "",
      department: d.department,
      specialty: d.specialty,
      unit: d.unit || "",
      room: d.room || "",
      available: !!d.available,
      currentToken: d.currentToken || 0,
      queueLength: queued,
      avgT: T,
      emergencyCount: emergencies,
      opdCap: cap,
      opdRemaining: remaining,
    });
  }
  return result;
}

export async function getDoctorOverview(doctorId) {
  const d = await Doctor.findById(doctorId)
    .populate("user", "name email")
    .lean();
  if (!d) return null;
  const cap = capForDate(d);
  const used = await countOpdForDate(d._id);
  const remaining = Math.max(0, cap - used);
  const apptsRaw = await Appointment.find({ doctor: doctorId })
    .sort({ token: 1 })
    .select(
      "token status priority patientEmail patientName patientAge durationMin startedAt endedAt createdAt prescription patient rxMeds rxDosage rxDuration rxNotes",
    )
    .lean();
  // Enrich with patient name if linked
  const appts = [];
  for (const a of apptsRaw) {
    let patientName = a.patientName || null;
    if (a.patient) {
      const p = await (await import("../models/Patient.js")).default
        .findById(a.patient)
        .populate("user", "name")
        .lean();
      patientName = p?.user?.name || null;
    }
    appts.push({
      ...a,
      patientName,
      rx: {
        meds: a.rxMeds || "",
        dosage: a.rxDosage || "",
        duration: a.rxDuration || "",
        notes: a.rxNotes || "",
      },
    });
  }
  return {
    id: d._id.toString(),
    name: d.user?.name || "",
    email: d.user?.email || "",
    department: d.department,
    specialty: d.specialty,
    available: !!d.available,
    room: d.room || "",
    unit: d.unit || "",
    currentToken: d.currentToken || 0,
    appointments: appts,
    opdCap: cap,
    opdRemaining: remaining,
  };
}

export async function doctorCard(doctorId) {
  const d = await Doctor.findById(doctorId)
    .populate("user", "name email")
    .lean();
  if (!d) return null;
  const queued = await Appointment.countDocuments({
    doctor: d._id,
    status: { $in: ["queued", "in_progress"] },
  });
  const lastDur = await getLastCompletedDurations(d._id, 5);
  const T = lastDur.length
    ? Math.round(lastDur.reduce((a, b) => a + b, 0) / lastDur.length)
    : 10;
  const cap = capForDate(d);
  const used = await countOpdForDate(d._id);
  const remaining = Math.max(0, cap - used);
  return {
    id: d._id.toString(),
    name: d.user?.name || "",
    email: d.user?.email || "",
    department: d.department,
    specialty: d.specialty,
    available: !!d.available,
    currentToken: d.currentToken || 0,
    queueLength: queued,
    avgT: T,
    opdCap: cap,
    opdRemaining: remaining,
  };
}
