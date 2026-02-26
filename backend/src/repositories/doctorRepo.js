import Doctor from '../models/Doctor.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import { getLastCompletedDurations } from './appointmentRepo.js';

export async function listDoctorsWithQueue() {
  const docs = await Doctor.find().populate('user', 'name email').lean();
  const result = [];
  for (const d of docs) {
    const queued = await Appointment.countDocuments({ doctor: d._id, status: { $in: ['queued', 'in_progress'] } });
    const emergencies = await Appointment.countDocuments({ doctor: d._id, status: { $in: ['queued', 'in_progress'] }, priority: 'emergency' });
    const lastDur = await getLastCompletedDurations(d._id, 5);
    const T = lastDur.length ? Math.round(lastDur.reduce((a, b) => a + b, 0) / lastDur.length) : 10;
    result.push({
      id: d._id.toString(),
      name: d.user?.name || '',
      email: d.user?.email || '',
      department: d.department,
      specialty: d.specialty,
      unit: d.unit || '',
      room: d.room || '',
      available: !!d.available,
      currentToken: d.currentToken || 0,
      queueLength: queued,
      avgT: T,
      emergencyCount: emergencies
    });
  }
  return result;
}

export async function getDoctorOverview(doctorId) {
  const d = await Doctor.findById(doctorId).populate('user', 'name email').lean();
  if (!d) return null;
  const apptsRaw = await Appointment.find({ doctor: doctorId })
    .sort({ token: 1 })
    .select('token status priority patientEmail patientName patientAge durationMin startedAt endedAt createdAt prescription patient rxMeds rxDosage rxDuration rxNotes')
    .lean();
  // Enrich with patient name if linked
  const appts = [];
  for (const a of apptsRaw) {
    let patientName = a.patientName || null;
    if (a.patient) {
      const p = await (await import('../models/Patient.js')).default.findById(a.patient).populate('user', 'name').lean();
      patientName = p?.user?.name || null;
    }
    appts.push({ ...a, patientName, rx: { meds: a.rxMeds || '', dosage: a.rxDosage || '', duration: a.rxDuration || '', notes: a.rxNotes || '' } });
  }
  return {
    id: d._id.toString(),
    name: d.user?.name || '',
    email: d.user?.email || '',
    department: d.department,
    specialty: d.specialty,
    available: !!d.available,
    room: d.room || '',
    unit: d.unit || '',
    currentToken: d.currentToken || 0,
    appointments: appts
  };
}

export async function doctorCard(doctorId) {
  const d = await Doctor.findById(doctorId).populate('user', 'name email').lean();
  if (!d) return null;
  const queued = await Appointment.countDocuments({ doctor: d._id, status: { $in: ['queued', 'in_progress'] } });
  const lastDur = await getLastCompletedDurations(d._id, 5);
  const T = lastDur.length ? Math.round(lastDur.reduce((a, b) => a + b, 0) / lastDur.length) : 10;
  return {
    id: d._id.toString(),
    name: d.user?.name || '',
    email: d.user?.email || '',
    department: d.department,
    specialty: d.specialty,
    available: !!d.available,
    currentToken: d.currentToken || 0,
    queueLength: queued,
    avgT: T
  };
}

