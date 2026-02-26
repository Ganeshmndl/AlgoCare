import { getDoctorOverview, listDoctorsWithQueue } from '../repositories/doctorRepo.js';
import Doctor from '../models/Doctor.js';

export async function listDoctors(_req, res) {
  const items = await listDoctorsWithQueue();
  res.json(items);
}

export async function getDoctorDetails(req, res) {
  const { doctorId } = req.params;
  const item = await getDoctorOverview(doctorId);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
}

export async function listPublicSlots(req, res) {
  const { doctorId } = req.params;
  const doc = await Doctor.findById(doctorId).select('slots').lean();
  if (!doc) return res.status(404).json({ error: 'Not found' });
  const slots = (doc.slots || []).map(s => ({
    id: s._id?.toString(),
    date: s.date,
    start: s.start,
    end: s.end,
    booked: !!s.booked
  }));
  res.json(slots);
}
