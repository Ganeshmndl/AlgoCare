import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Patient from "../models/Patient.js";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";

export async function signup({
  email,
  password,
  name,
  role,
  phone,
  countryCode,
}) {
  if (!email && !phone) {
    throw new Error("Either email or phone number is required");
  }

  const normalized = {
    email: email?.trim(),
    name: name?.trim(),
    role,
    countryCode: countryCode || "+91",
    phone: phone ? String(phone).replace(/\D/g, "") : undefined,
  };

  if (normalized.phone) {
    if (!/^\d{6,15}$/.test(normalized.phone)) {
      throw new Error("Invalid phone format. Use digits only, 6-15 length");
    }
    if (!/^\+\d{1,3}$/.test(normalized.countryCode)) {
      throw new Error("Invalid country code. Example: +1, +44, +91");
    }
  }
  if (normalized.email) {
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(normalized.email)) {
      throw new Error("Invalid email format");
    }
  }
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }
  if (!normalized.name) {
    throw new Error("Name is required");
  }

  if (normalized.email) {
    const emailExists = await User.findOne({ email: normalized.email });
    if (emailExists) {
      throw new Error("Email already in use");
    }
  }

  if (normalized.phone) {
    const phoneExists = await User.findOne({ phone: normalized.phone });
    if (phoneExists) {
      throw new Error("Phone number already in use");
    }
  }

  const passwordHash = await User.hashPassword(password);
  let user;
  try {
    user = await User.create({
      email: normalized.email || undefined,
      phone: normalized.phone || undefined,
      countryCode: normalized.countryCode,
      passwordHash,
      role: normalized.role,
      name: normalized.name,
    });
  } catch (e) {
    if (e?.code === 11000) {
      const key = Object.keys(e.keyPattern || {})[0];
      if (key === "email") throw new Error("Email already in use");
      if (key === "phone") throw new Error("Phone number already in use");
    }
    throw new Error(e.message || "Signup failed");
  }

  if (role === "patient") {
    const patient = await Patient.create({ user: user._id });
    if (email) {
      const appts = await Appointment.find({
        patientEmail: email,
        patient: { $exists: false },
      });
      for (const a of appts) {
        a.patient = patient._id;
        await a.save();
      }
    }
    if (normalized.phone) {
      const apptsByPhone = await Appointment.find({
        patientPhone: normalized.phone,
        patient: { $exists: false },
      });
      for (const a of apptsByPhone) {
        a.patient = patient._id;
        await a.save();
      }
    }
  } else if (role === "doctor") {
    await Doctor.create({ user: user._id });
  }

  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

export async function login({ email, phone, password }) {
  let user;
  if (email) {
    const em = email.trim();
    user = await User.findOne({ email: em });
  } else if (phone) {
    const ph = String(phone).replace(/\D/g, "");
    user = await User.findOne({ phone: ph });
  } else {
    throw new Error("Email or phone number is required");
  }

  if (!user) {
    throw new Error("Invalid credentials");
  }

  const ok = await user.comparePassword(password);
  if (!ok) {
    throw new Error("Invalid credentials");
  }

  const token = signToken(user);
  return { token, user: sanitizeUser(user) };
}

export function signToken(user) {
  const payload = {
    sub: user._id.toString(),
    role: user.role,
    email: user.email,
    name: user.name,
  };
  const secret = process.env.JWT_SECRET || "dev-secret";
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    phone: user.phone,
    countryCode: user.countryCode,
    role: user.role,
    name: user.name,
  };
}
