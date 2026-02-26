import Resource from '../models/Resource.js';
import { broadcastPulse, broadcastResourcesDirty } from '../socket/index.js';
import { countAvailableBeds, getActiveDoctorsCount, getAverageWaitTime } from '../repositories/resourceRepo.js';
import Appointment from '../models/Appointment.js';
import { computeMovingAverageETA } from '../services/queueEngine.js';
import { emitQueueUpdate, emitDoctorUpdate } from '../socket/index.js';
import { doctorCard } from '../repositories/doctorRepo.js';

async function emitPulse() {
  const pulse = {
    activeDoctors: await getActiveDoctorsCount(),
    availableBeds: await countAvailableBeds(),
    avgWaitMin: await getAverageWaitTime()
  };
  broadcastPulse(pulse);
}

export async function listResources(_req, res) {
  const items = await Resource.find().lean();
  res.json(items);
}

export async function createResource(req, res) {
  const { type, subtype, status, quantity, metadata } = req.body;
  const item = await Resource.create({ type, subtype, status, quantity, metadata });
  await emitPulse();
  try { broadcastResourcesDirty(); } catch {}
  res.status(201).json(item);
}

export async function updateResource(req, res) {
  const { id } = req.params;
  const { status, quantity, metadata } = req.body;
  const item = await Resource.findById(id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  const prevStatus = item.status;
  if (typeof status !== 'undefined') item.status = status;
  if (typeof quantity !== 'undefined') item.quantity = quantity;
  item.metadata = { ...(item.metadata || {}), ...(metadata || {}) };
  if (prevStatus !== item.status) {
    if (!Array.isArray(item.metadata.history)) item.metadata.history = [];
    item.metadata.history.push({ at: new Date(), status: item.status });
  }
  const saved = await item.save();
  await emitPulse();
  try { broadcastResourcesDirty(); } catch {}
  res.json(saved.toObject());
}

export async function deleteResource(req, res) {
  const { id } = req.params;
  await Resource.findByIdAndDelete(id);
  await emitPulse();
  try { broadcastResourcesDirty(); } catch {}
  res.json({ ok: true });
}

export async function listAppointments(req, res) {
  const { email, doctorId, status } = req.query;
  const q = {};
  if (email) q.patientEmail = email;
  if (doctorId) q.doctor = doctorId;
  if (status) q.status = status;
  const items = await Appointment.find(q).sort({ createdAt: -1 }).lean();
  res.json(items);
}

export async function updateAppointmentStatus(req, res) {
  const { id } = req.params;
  const { status } = req.body;
  if (!['queued','in_progress','completed','cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  const appt = await Appointment.findByIdAndUpdate(id, { status }, { new: true }).lean();
  if (!appt) return res.status(404).json({ error: 'Not found' });
  try {
    const data = await computeMovingAverageETA(appt.doctor.toString());
    emitQueueUpdate(appt.doctor.toString(), data);
    const card = await doctorCard(appt.doctor.toString());
    emitDoctorUpdate(card);
  } catch {}
  res.json(appt);
}

export async function deleteAppointment(req, res) {
  const { id } = req.params;
  await Appointment.findByIdAndDelete(id);
  res.json({ ok: true });
}
