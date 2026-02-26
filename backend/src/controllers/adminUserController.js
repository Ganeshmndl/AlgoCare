import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';

export async function createDoctorUser(req, res) {
  const { email, name, password, department, specialty, education, workingHours } = req.body;
  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ error: 'Email already exists' });
  const passwordHash = await User.hashPassword(password || 'Doctor@123');
  const user = await User.create({ email, passwordHash, role: 'doctor', name });
  const doc = await Doctor.create({ user: user._id, department, specialty, education, workingHours });
  res.status(201).json({ user: { id: user._id, email: user.email, name: user.name }, doctor: doc });
}

export async function resetPassword(req, res) {
  const { userId } = req.params;
  const { password } = req.body;
  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ error: 'Not found' });
  user.passwordHash = await User.hashPassword(password);
  await user.save();
  res.json({ ok: true });
}

export async function listUsers(req, res) {
  const items = await User.find().select('email role name').lean();
  res.json(items);
}

export async function deleteUser(req, res) {
  const { userId } = req.params;
  await Patient.deleteMany({ user: userId });
  await Doctor.deleteMany({ user: userId });
  await User.findByIdAndDelete(userId);
  res.json({ ok: true });
}

export async function updateUserProfile(req, res) {
  const { userId } = req.params;
  const { name, email, role } = req.body;
  const user = await User.findById(userId);
  if (!user) return res.status(404).json({ error: 'Not found' });
  if (email && email !== user.email) {
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ error: 'Email already in use' });
    user.email = email;
  }
  if (name) user.name = name;
  if (role && role !== user.role) {
    user.role = role;
    if (role === 'doctor') {
      const exists = await Doctor.findOne({ user: userId });
      if (!exists) await Doctor.create({ user: userId });
    }
    if (role === 'patient') {
      const exists = await Patient.findOne({ user: userId });
      if (!exists) await Patient.create({ user: userId });
    }
    if (role === 'admin') {
      // keep existing profile docs; they no longer affect permissions
    }
  }
  await user.save();
  res.json({ id: user._id, email: user.email, name: user.name, role: user.role });
}

export async function getUserProfile(req, res) {
  const { userId } = req.params;
  const user = await User.findById(userId).select('email name role').lean();
  if (!user) return res.status(404).json({ error: 'Not found' });
  const doctor = user.role==='doctor' ? await (await import('../models/Doctor.js')).default.findOne({ user: userId }).lean() : null;
  const patient = user.role==='patient' ? await (await import('../models/Patient.js')).default.findOne({ user: userId }).lean() : null;
  res.json({ user, doctor, patient });
}

export async function updateDoctorByUser(req, res) {
  const { userId } = req.params;
  const { department, specialty, education, educationItems, workingHours, unit, room, available } = req.body;
  const doc = await (await import('../models/Doctor.js')).default.findOneAndUpdate(
    { user: userId },
    { department, specialty, education, educationItems, workingHours, unit, room, available },
    { new: true }
  ).lean();
  if (!doc) return res.status(404).json({ error: 'Not found' });
  res.json(doc);
}

export async function updatePatientByUser(req, res) {
  const { userId } = req.params;
  const { name, age, gender, phone, address } = req.body;
  const patModel = (await import('../models/Patient.js')).default;
  const patient = await patModel.findOneAndUpdate({ user: userId }, { age, gender, phone, address }, { new: true }).lean();
  if (!patient) return res.status(404).json({ error: 'Not found' });
  if (name) await (await import('../models/User.js')).default.findByIdAndUpdate(userId, { name });
  res.json(patient);
}
