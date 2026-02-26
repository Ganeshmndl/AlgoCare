import Doctor from '../models/Doctor.js';
import Resource from '../models/Resource.js';
import Appointment from '../models/Appointment.js';

export async function countAvailableBeds() {
  return Resource.countDocuments({ type: 'bed', status: 'available' });
}

export async function getActiveDoctorsCount() {
  return Doctor.countDocuments({ available: true });
}

export async function getAverageWaitTime() {
  const docs = await Appointment.find({ status: 'completed', durationMin: { $gt: 0 } })
    .sort({ endedAt: -1 })
    .limit(25)
    .select('durationMin')
    .lean();
  if (!docs.length) return 10;
  const avg = Math.round(docs.reduce((a, b) => a + b.durationMin, 0) / docs.length);
  return Math.max(1, avg);
}

