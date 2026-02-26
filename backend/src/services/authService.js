import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';

export async function signup({ email, password, name, role }) {
  const exists = await User.findOne({ email });
  if (exists) {
    throw new Error('Email already in use');
  }
  const passwordHash = await User.hashPassword(password);
  const user = await User.create({ email, passwordHash, role, name });
  // Create role profile and link historical appointments by email
  if (role === 'patient') {
    const patient = await Patient.create({ user: user._id });
    const appts = await Appointment.find({ patientEmail: email, patient: { $exists: false } });
    for (const a of appts) {
      a.patient = patient._id;
      await a.save();
    }
  } else if (role === 'doctor') {
    await Doctor.create({ user: user._id });
  }
  return sanitizeUser(user);
}

export async function login({ email, password }) {
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error('Invalid credentials');
  }
  const ok = await user.comparePassword(password);
  if (!ok) {
    throw new Error('Invalid credentials');
  }
  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

export function signToken(user) {
  const payload = { sub: user._id.toString(), role: user.role, email: user.email, name: user.name };
  const secret = process.env.JWT_SECRET || 'dev-secret';
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name
  };
}
