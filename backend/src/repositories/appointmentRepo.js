import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import { sendTicketEmail } from "../utils/email.js";

export async function getLastCompletedDurations(doctorId, limit = 5) {
  const docs = await Appointment.find({
    doctor: doctorId,
    status: "completed",
    durationMin: { $gt: 0 },
  })
    .sort({ endedAt: -1 })
    .limit(limit)
    .select("durationMin")
    .lean();
  return docs.map((d) => d.durationMin);
}

export async function getQueueForDoctor(doctorId) {
  const items = await Appointment.find({
    doctor: doctorId,
    status: { $in: ["queued", "in_progress"] },
  })
    .select(
      "token status priority isSenior patientEmail patientPhone patientCountryCode patientName patientAge createdAt startedAt pausedAt",
    )
    .lean();
  const orderPriority = { emergency: 0, senior: 1, normal: 2 };
  items.sort((a, b) => {
    // in_progress ahead of queued
    if (a.status !== b.status) return a.status === "in_progress" ? -1 : 1;
    const pa = orderPriority[a.priority] ?? 99;
    const pb = orderPriority[b.priority] ?? 99;
    if (pa !== pb) return pa - pb;
    return a.token - b.token;
  });
  return items;
}

export async function appendCompleted(appointmentId, prescription, rx) {
  const now = new Date();
  const appt = await Appointment.findById(appointmentId);
  if (!appt) return null;
  appt.status = "completed";
  appt.endedAt = now;
  if (appt.startedAt) {
    const pausedOngoingMs = appt.pausedAt ? now - appt.pausedAt : 0;
    const effectiveMs =
      now - appt.startedAt - (appt.pauseMs || 0) - pausedOngoingMs;
    const dur = Math.max(1, Math.round(effectiveMs / 60000));
    appt.durationMin = dur;
  }
  if (prescription) appt.prescription = prescription;
  if (rx) {
    if (typeof rx.meds !== "undefined") appt.rxMeds = rx.meds;
    if (typeof rx.dosage !== "undefined") appt.rxDosage = rx.dosage;
    if (typeof rx.duration !== "undefined") appt.rxDuration = rx.duration;
    if (typeof rx.notes !== "undefined") appt.rxNotes = rx.notes;
  }
  await appt.save();
  return appt;
}

export async function createTicket(
  doctorId,
  patientEmail,
  priority = "normal",
  patientName,
  patientAge,
  patientPhone,
  patientCountryCode,
) {
  // Enforce daily OPD capacity unless emergency
  if (priority !== "emergency") {
    const Doctor = (await import("../models/Doctor.js")).default;
    const d = await Doctor.findById(doctorId).lean();
    if (!d) throw new Error("Doctor not found");
    const start = new Date(); start.setHours(0,0,0,0);
    const end = new Date(); end.setHours(23,59,59,999);
    const used = await Appointment.countDocuments({
      doctor: doctorId,
      createdAt: { $gte: start, $lte: end },
      status: { $ne: "cancelled" },
      priceType: "opd",
    });
    const plan = (d.weeklyOpdCap || []).find(p => new Date(p.date).setHours(0,0,0,0) === start.getTime());
    const cap = typeof plan?.cap === "number" ? plan.cap : (d.defaultDailyOpdCap || 20);
    if (used >= cap) {
      throw new Error("Doctor OPD slots are full for today");
    }
  }
  const last = await Appointment.findOne({ doctor: doctorId })
    .sort({ token: -1 })
    .select("token")
    .lean();
  const nextToken = last ? last.token + 1 : 1;

  // Check if patient is senior (age >= 60)
  const isSenior = patientAge >= 60;

  // Update priority if senior citizen
  let finalPriority = priority;
  if (isSenior && priority === "normal") {
    finalPriority = "senior";
  }

  // resolve fees
  const doc = await Doctor.findById(doctorId).select("opdFee").lean();
  const base =
    typeof doc?.opdFee === "number"
      ? doc.opdFee
      : parseInt(process.env.OPD_FEE || process.env.OPD_FEE_DEFAULT || "0", 10);
  const gstPct = 18;
  const gst = Math.round((base * gstPct) / 100);
  const total = base + gst;

  const appt = await Appointment.create({
    doctor: doctorId,
    patientEmail,
    patientPhone,
    patientCountryCode,
    patientName,
    patientAge,
    isSenior,
    priority: finalPriority,
    token: nextToken,
    status: "queued",
    feeBase: base,
    feeGst: gst,
    feeTotal: total,
    currency: "INR",
    priceType: "opd",
  });

  if (patientEmail) {
    const subject = "AlgoCare OPD Ticket";
    const seniorMsg = isSenior ? " [Senior Citizen - Priority Booking]" : "";
    const text = `Your token is ${nextToken}. Priority: ${finalPriority.toUpperCase()}${seniorMsg}. Fee: ₹${total} (₹${base} + ₹${gst} GST).`;
    await sendTicketEmail(patientEmail, subject, text);
  }

  // Notify patient rooms (email and phone) about new ticket
  try {
    const { emitPatientUpdate } = await import("../socket/index.js");
    emitPatientUpdate({
      email: patientEmail,
      phone: patientPhone,
      payload: { type: "ticket", ticket: appt.toObject() },
    });
  } catch {}

  return appt.toObject();
}

export async function startNextForDoctor(doctorId, onlyEmergency = false) {
  // Ensure single in-progress at a time
  const existing = await Appointment.findOne({
    doctor: doctorId,
    status: "in_progress",
  });
  if (existing) return existing.toObject();

  const base = { doctor: doctorId, status: "queued" };
  let query = onlyEmergency ? { ...base, priority: "emergency" } : base;

  // Always fetch and sort in memory to avoid invalid MongoDB sort expressions
  const candidates = await Appointment.find(query)
    .select("_id priority token")
    .lean();
  const priorityOrder = { emergency: 0, senior: 1, normal: 2 };
  candidates.sort((a, b) => {
    const pa = priorityOrder[a.priority] ?? 99;
    const pb = priorityOrder[b.priority] ?? 99;
    if (pa !== pb) return pa - pb;
    return a.token - b.token;
  });
  if (candidates.length === 0) return null;
  const appointmentId = candidates[0]._id;
  const fullAppt = await Appointment.findById(appointmentId);
  fullAppt.status = "in_progress";
  fullAppt.startedAt = new Date();
  await fullAppt.save();
  await Doctor.findOneAndUpdate(
    { _id: doctorId },
    { currentToken: fullAppt.token, available: true },
  );
  return fullAppt.toObject();
}

export async function getCurrentInProgressForDoctor(doctorId) {
  return Appointment.findOne({ doctor: doctorId, status: "in_progress" })
    .sort({ token: 1 })
    .lean();
}
