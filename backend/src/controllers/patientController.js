import Appointment from "../models/Appointment.js";
import Patient from "../models/Patient.js";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import {
  emitSlotsUpdate,
  emitQueueUpdate,
  emitDoctorUpdate,
} from "../socket/index.js";
import { computeMovingAverageETA } from "../services/queueEngine.js";
import { doctorCard } from "../repositories/doctorRepo.js";

export async function getHistoryByEmail(req, res) {
  const { email, phone } = req.query;
  if (!email && !phone)
    return res.status(400).json({ error: "Email or phone required" });
  const query = email
    ? { patientEmail: email }
    : { patientPhone: String(phone).replace(/\D/g, "") };
  const items = await Appointment.find(query)
    .sort({ createdAt: -1 })
    .populate({
      path: "doctor",
      select: "department specialty room unit user",
      populate: { path: "user", select: "name email" },
    })
    .lean();
  const shaped = items.map((a) => ({
    ...a,
    doctorName: a.doctor?.user?.name || "",
    doctorEmail: a.doctor?.user?.email || "",
    doctorDepartment: a.doctor?.department || "",
    doctorSpecialty: a.doctor?.specialty || "",
    doctorRoom: a.doctor?.room || "",
    doctorUnit: a.doctor?.unit || "",
    rx: {
      meds: a.rxMeds || "",
      dosage: a.rxDosage || "",
      duration: a.rxDuration || "",
      notes: a.rxNotes || "",
    },
  }));
  res.json(shaped);
}

export async function getMe(req, res) {
  const id = req.user?.sub;
  const user = await User.findById(id)
    .select("email phone countryCode name role")
    .lean();
  const patient = await Patient.findOne({ user: id }).lean();
  if (!user || !patient) return res.status(404).json({ error: "Not found" });
  res.json({ user, patient });
}

export async function updateMe(req, res) {
  const id = req.user?.sub;
  const { name, age, gender, phone, countryCode } = req.body;

  // Check for duplicate phone if provided and different from current
  if (phone) {
    const existingUser = await User.findOne({ phone, _id: { $ne: id } });
    if (existingUser) {
      return res.status(400).json({ error: "Phone number already in use" });
    }
  }

  const user = await User.findByIdAndUpdate(
    id,
    {
      name,
      ...(phone ? { phone } : {}),
      ...(countryCode ? { countryCode } : {}),
    },
    { new: true },
  )
    .select("email phone countryCode name role")
    .lean();
  const patient = await Patient.findOneAndUpdate(
    { user: id },
    { age, gender },
    { new: true },
  ).lean();
  res.json({ user, patient });
}

export async function changePassword(req, res) {
  const id = req.user?.sub;
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(id);
  if (!user) return res.status(404).json({ error: "Not found" });
  const ok = await user.comparePassword(currentPassword);
  if (!ok) return res.status(400).json({ error: "Invalid current password" });
  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();
  res.json({ ok: true });
}

export async function bookSlot(req, res) {
  const id = req.user?.sub;
  const { doctorId, slotId } = req.body;
  const user = await User.findById(id).select("email").lean();
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  // compute fee for appointment booking
  const doc = await Doctor.findById(doctorId).select("appointmentFee").lean();
  const base = typeof doc?.appointmentFee === "number" ? doc.appointmentFee : 0;
  const gstPct = 18;
  const gst = Math.round((base * gstPct) / 100);
  const total = base + gst;
  const update = await Doctor.findOneAndUpdate(
    { _id: doctorId, "slots._id": slotId, "slots.booked": false },
    {
      $set: {
        "slots.$.booked": true,
        "slots.$.bookedBy": user.email,
        "slots.$.priceBase": base,
        "slots.$.priceGst": gst,
        "slots.$.priceTotal": total,
        "slots.$.currency": "INR",
      },
    },
    { new: true },
  )
    .select("slots")
    .lean();
  if (!update) return res.status(400).json({ error: "Slot not available" });
  const slot = (update.slots || []).find((s) => s._id.toString() === slotId);
  try {
    emitSlotsUpdate(doctorId);
  } catch {}
  res.status(201).json({ booked: true, slot });
}

export async function cancelSlot(req, res) {
  const id = req.user?.sub;
  const { doctorId, slotId } = req.body;
  const user = await User.findById(id).select("email").lean();
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  // Only allow cancel if this user booked the slot and it's still in the future
  const doctor = await Doctor.findOne({
    _id: doctorId,
    "slots._id": slotId,
    "slots.booked": true,
    "slots.bookedBy": user.email,
  })
    .select("slots")
    .lean();
  if (!doctor) return res.status(400).json({ error: "Slot not cancelable" });
  const slot = (doctor.slots || []).find((s) => s._id.toString() === slotId);
  const slotDate = new Date(slot?.date);
  const now = new Date();
  if (slotDate < now)
    return res.status(400).json({ error: "Past slot cannot be canceled" });
  const updated = await Doctor.findOneAndUpdate(
    { _id: doctorId, "slots._id": slotId },
    { $set: { "slots.$.booked": false, "slots.$.bookedBy": null } },
    { new: true },
  )
    .select("slots")
    .lean();
  try {
    emitSlotsUpdate(doctorId);
  } catch {}
  res.json({ canceled: true, slotId });
}

export async function cancelAppointment(req, res) {
  const id = req.user?.sub;
  const { appointmentId } = req.params;
  const user = await User.findById(id).select("email").lean();
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  const appt = await Appointment.findOneAndUpdate(
    { _id: appointmentId, patientEmail: user.email, status: "queued" },
    { status: "cancelled" },
    { new: true },
  ).lean();
  if (!appt)
    return res.status(400).json({ error: "Unable to cancel this appointment" });
  try {
    const data = await computeMovingAverageETA(appt.doctor.toString());
    emitQueueUpdate(appt.doctor.toString(), data);
    const card = await doctorCard(appt.doctor.toString());
    emitDoctorUpdate(card);
  } catch {}
  res.json({ canceled: true, appointmentId });
}
