import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';

export async function listPatients(_req, res) {
  const items = await Patient.find().populate('user', 'email name').lean();
  res.json(items);
}

export async function createPatient(req, res) {
  const { email, name, password } = req.body;
  if (!email || !name) return res.status(400).json({ error: 'Missing fields' });
  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ error: 'Email already exists' });
  const passwordHash = await User.hashPassword(password || 'Patient@123');
  const user = await User.create({ email, passwordHash, role: 'patient', name });
  const patient = await Patient.create({ user: user._id });
  // Link historical appointments by email
  const appts = await Appointment.find({ patientEmail: email, patient: { $exists: false } });
  for (const a of appts) {
    a.patient = patient._id;
    await a.save();
  }
  res.status(201).json({ user: { id: user._id, email: user.email, name: user.name }, patient });
}

export async function updatePatient(req, res) {
  const { patientId } = req.params;
  const { name, age, gender, phone, address } = req.body;
  const patient = await Patient.findByIdAndUpdate(patientId, { age, gender, phone, address }, { new: true }).lean();
  if (!patient) return res.status(404).json({ error: 'Not found' });
  if (name) {
    await User.findByIdAndUpdate(patient.user, { name });
  }
  res.json(patient);
}

export async function deletePatient(req, res) {
  const { patientId } = req.params;
  const patient = await Patient.findById(patientId).lean();
  if (patient) {
    await User.findByIdAndDelete(patient.user);
  }
  await Patient.findByIdAndDelete(patientId);
  res.json({ ok: true });
}

