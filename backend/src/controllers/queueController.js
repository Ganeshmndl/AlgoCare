import { computeMovingAverageETA } from '../services/queueEngine.js';
import { emitQueueUpdate, broadcastPulse } from '../socket/index.js';
import { createTicket, startNextForDoctor, getCurrentInProgressForDoctor } from '../repositories/appointmentRepo.js';
import { appendCompleted } from '../repositories/appointmentRepo.js';
import { countAvailableBeds, getAverageWaitTime, getActiveDoctorsCount } from '../repositories/resourceRepo.js';
import { doctorCard } from '../repositories/doctorRepo.js';
import { emitDoctorUpdate } from '../socket/index.js';
import Appointment from '../models/Appointment.js';

export async function getDoctorQueue(req, res) {
  try {
    const { doctorId } = req.params;
    const data = await computeMovingAverageETA(doctorId);
    emitQueueUpdate(doctorId, data);
    res.json(data);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

export async function postCallNext(req, res) {
  try {
    const { doctorId } = req.params;
    const onlyEmergency = (req.query?.priority === 'emergency');
    const appt = await startNextForDoctor(doctorId, onlyEmergency);
    const data = await computeMovingAverageETA(doctorId);
    emitQueueUpdate(doctorId, data);
    const card = await doctorCard(doctorId);
    if (card) emitDoctorUpdate(card);
    try {
      const pulse = {
        activeDoctors: await getActiveDoctorsCount(),
        availableBeds: await countAvailableBeds(),
        avgWaitMin: await getAverageWaitTime()
      };
      broadcastPulse(pulse);
    } catch {}
    const shaped = appt ? { ...appt, rx: { meds: appt.rxMeds || '', dosage: appt.rxDosage || '', duration: appt.rxDuration || '', notes: appt.rxNotes || '' } } : null;
    res.json({ inProgress: shaped, queue: data });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

export async function postComplete(req, res) {
  try {
    const { doctorId } = req.params;
    const { appointmentId, prescription, rxMeds, rxDosage, rxDuration, rxNotes } = req.body;
    const current = appointmentId ? { _id: appointmentId } : await getCurrentInProgressForDoctor(doctorId);
    if (!current) return res.status(404).json({ error: 'No in-progress appointment' });
    const rx = (rxMeds || rxDosage || rxDuration || rxNotes) ? { meds: rxMeds, dosage: rxDosage, duration: rxDuration, notes: rxNotes } : undefined;
    const done = await appendCompleted(current._id, prescription, rx);
    // Auto-release any occupied bed assigned to this patient email
    try {
      const Resource = (await import('../models/Resource.js')).default;
      const target = await Resource.findOne({ type: 'bed', status: 'occupied', 'metadata.assignedTo.email': done.patientEmail });
      if (target) {
        target.status = 'available';
        target.metadata = { ...(target.metadata||{}), assignedTo: null };
        if (!Array.isArray(target.metadata.history)) target.metadata.history = [];
        target.metadata.history.push({ at: new Date(), status: 'available' });
        await target.save();
        const { broadcastResourcesDirty } = await import('../socket/index.js');
        try { broadcastResourcesDirty(); } catch {}
      }
    } catch {}
    const data = await computeMovingAverageETA(doctorId);
    emitQueueUpdate(doctorId, data);
    const card = await doctorCard(doctorId);
    if (card) emitDoctorUpdate(card);
    try {
      const pulse = {
        activeDoctors: await getActiveDoctorsCount(),
        availableBeds: await countAvailableBeds(),
        avgWaitMin: await getAverageWaitTime()
      };
      broadcastPulse(pulse);
    } catch {}
    const shaped = done ? { ...done.toObject?.() || done, rx: { meds: done.rxMeds || '', dosage: done.rxDosage || '', duration: done.rxDuration || '', notes: done.rxNotes || '' } } : null;
    res.json({ completed: shaped, queue: data });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

export async function postPause(req, res) {
  try {
    const { doctorId } = req.params;
    const current = await getCurrentInProgressForDoctor(doctorId);
    if (!current) return res.status(404).json({ error: 'No in-progress appointment' });
    const appt = await Appointment.findById(current._id);
    if (!appt.pausedAt) appt.pausedAt = new Date();
    await appt.save();
    const shaped = { ...appt.toObject(), rx: { meds: appt.rxMeds || '', dosage: appt.rxDosage || '', duration: appt.rxDuration || '', notes: appt.rxNotes || '' } };
    try {
      const data = await computeMovingAverageETA(doctorId);
      emitQueueUpdate(doctorId, data);
    } catch {}
    res.json({ inProgress: shaped });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

export async function postResume(req, res) {
  try {
    const { doctorId } = req.params;
    const current = await getCurrentInProgressForDoctor(doctorId);
    if (!current) return res.status(404).json({ error: 'No in-progress appointment' });
    const appt = await Appointment.findById(current._id);
    if (appt.pausedAt) {
      appt.pauseMs = (appt.pauseMs || 0) + (Date.now() - appt.pausedAt.getTime());
      appt.pausedAt = undefined;
    }
    await appt.save();
    const shaped = { ...appt.toObject(), rx: { meds: appt.rxMeds || '', dosage: appt.rxDosage || '', duration: appt.rxDuration || '', notes: appt.rxNotes || '' } };
    try {
      const data = await computeMovingAverageETA(doctorId);
      emitQueueUpdate(doctorId, data);
    } catch {}
    res.json({ inProgress: shaped });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

export async function postTicket(req, res) {
  try {
    const { doctorId, email, phone, countryCode, priority, name, age } =
      req.body;
    if (!doctorId)
      return res.status(400).json({ error: "Missing doctorId" });
    // Normalize phone: digits only
    const normalizedPhone = phone ? String(phone).replace(/\D/g, "") : undefined;
    const normalizedCountry =
      countryCode && /^\+\d{1,3}$/.test(countryCode) ? countryCode : undefined;
    const ticket = await createTicket(
      doctorId,
      email || undefined,
      priority || "normal",
      name,
      age,
      normalizedPhone,
      normalizedCountry,
    );
    try {
      const data = await computeMovingAverageETA(doctorId);
      emitQueueUpdate(doctorId, data);
    } catch {}
    const card = await doctorCard(doctorId);
    if (card) emitDoctorUpdate(card);
    try {
      const pulse = {
        activeDoctors: await getActiveDoctorsCount(),
        availableBeds: await countAvailableBeds(),
        avgWaitMin: await getAverageWaitTime()
      };
      broadcastPulse(pulse);
    } catch {}
    res.status(201).json(ticket);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}

export async function getPulse(_req, res) {
  try {
    const activeDoctors = await getActiveDoctorsCount();
    const beds = await countAvailableBeds();
    const avgWaitMin = await getAverageWaitTime();
    res.json({ activeDoctors, availableBeds: beds, avgWaitMin });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
}
