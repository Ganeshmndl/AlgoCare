import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import User from "../src/models/User.js";
import Doctor from "../src/models/Doctor.js";
import Patient from "../src/models/Patient.js";
import Resource from "../src/models/Resource.js";
import Appointment from "../src/models/Appointment.js";

// Load .env from current cwd; if missing, try parent of seed directory.
dotenv.config();
if (!process.env.MONGODB_URI) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const envPath = path.join(__dirname, "..", ".env");
  dotenv.config({ path: envPath });
}

const indianNames = [
  ["Aarav", "Sharma"],
  ["Vihaan", "Gupta"],
  ["Advait", "Iyer"],
  ["Ishaan", "Mehta"],
  ["Riya", "Patel"],
  ["Neeraj", "Verma"],
];

const nepaliNames = [
  ["Binod", "Adhikari"],
  ["Sita", "Shrestha"],
  ["Prakash", "Rai"],
  ["Nirmala", "Karki"],
  ["Kiran", "Thapa"],
  ["Sujan", "Gurung"],
  ["Anisha", "Maharjan"],
  ["Pratik", "Bhandari"],
  ["Aayush", "KC"],
  ["Rashmi", "Acharya"],
];

async function connect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI missing");
  await mongoose.connect(uri);
}

async function resetAll() {
  await Promise.all([
    mongoose.connection.collection("users").deleteMany({}),
    mongoose.connection.collection("doctors").deleteMany({}),
    mongoose.connection.collection("patients").deleteMany({}),
    mongoose.connection.collection("appointments").deleteMany({}),
    mongoose.connection.collection("resources").deleteMany({}),
  ]);
}
async function createAdmin() {
  const email = "admin@algocare.com";
  const password = "Admin@123";
  let admin = await User.findOne({ email });
  if (!admin) {
    const passwordHash = await User.hashPassword(password);
    admin = await User.create({
      email,
      passwordHash,
      role: "admin",
      name: "AlgoCare Admin",
    });
  }
  return admin;
}

const departments = [
  { department: "General Medicine", specialty: "Physician" },
  { department: "Cardiology", specialty: "Cardiologist" },
  { department: "Neurology", specialty: "Neurologist" },
  { department: "Orthopedics", specialty: "Orthopedic" },
  { department: "Emergency", specialty: "Emergency Physician" },
  { department: "ICU", specialty: "Intensivist" },
];

async function createDoctors() {
  const list = indianNames;
  const created = [];
  for (const [first, last] of list) {
    const email = `${first.toLowerCase()}.${last.toLowerCase()}@algocare.com`;
    let user = await User.findOne({ email });
    if (!user) {
      const passwordHash = await User.hashPassword("Doctor@123");
      user = await User.create({
        email,
        passwordHash,
        role: "doctor",
        name: `${first} ${last}`,
      });
    }
    let doc = await Doctor.findOne({ user: user._id });
    if (!doc) {
      const dep = departments[created.length % departments.length];
      doc = await Doctor.create({
        user: user._id,
        department: dep.department,
        specialty: dep.specialty,
        education: "MBBS",
        workingHours: { start: "09:00", end: "17:00", days: [1, 2, 3, 4, 5] },
        defaultDailyOpdCap: 20
      });
    }
    created.push(doc);
  }
  return created;
}

async function createPatients() {
  const list = nepaliNames;
  const created = [];
  for (const [first, last] of list) {
    const email = `${first.toLowerCase()}.${last.toLowerCase()}@gmail.com`;
    let user = await User.findOne({ email });
    if (!user) {
      const passwordHash = await User.hashPassword("Patient@123");
      user = await User.create({
        email,
        passwordHash,
        role: "patient",
        name: `${first} ${last}`,
      });
    }
    let existing = await Patient.findOne({ user: user._id });
    if (!existing) {
      existing = await Patient.create({ user: user._id });
    }
    created.push(existing);
  }
  return created;
}

async function seedResources() {
  const existingBeds = await Resource.countDocuments({ type: "bed" });
  if (existingBeds < 50) {
    const beds = [];
    for (let i = existingBeds; i < 50; i++) {
      beds.push({
        type: "bed",
        subtype: i % 10 === 0 ? "ICU" : i % 3 === 0 ? "Emergency" : "General",
        status:
          i % 7 === 0 ? "maintenance" : i % 4 === 0 ? "occupied" : "available",
        quantity: 1,
        metadata: {
          bedNumber: i + 1,
          ward: i % 10 === 0 ? "ICU" : i % 3 === 0 ? "ER" : "General",
          roomNo: Math.floor(i / 2) + 100,
          history: [
            { at: new Date(Date.now() - 86400000 * 2), status: "maintenance" },
            { at: new Date(Date.now() - 86400000 * 1), status: "available" },
          ],
        },
      });
    }
    await Resource.insertMany(beds);
  }
  let oxygen = await Resource.findOne({ type: "oxygen" });
  if (!oxygen) {
    oxygen = await Resource.create({
      type: "oxygen",
      quantity: 500,
      metadata: {
        unit: "L",
        usageHistory: [
          { date: new Date(Date.now() - 86400000 * 3), used: 80 },
          { date: new Date(Date.now() - 86400000 * 2), used: 120 },
          { date: new Date(Date.now() - 86400000 * 1), used: 60 },
        ],
      },
    });
  }
  let ventilators = await Resource.findOne({ type: "ventilator" });
  if (!ventilators) {
    ventilators = await Resource.create({
      type: "ventilator",
      quantity: 20,
      metadata: { unit: "units" },
    });
  }
  return { oxygen, ventilators };
}

export async function main() {
  await connect();
  await resetAll();
  await createAdmin();
  const doctors = await createDoctors();
  const patients = await createPatients();
  await seedResources();
  for (let idx = 0; idx < doctors.length; idx++) {
    const doc = doctors[idx];
    // seed 3 completed to provide moving-average duration
    for (let i = 0; i < 3; i++) {
      const p = patients[(i + doctors.indexOf(doc)) % patients.length];
      const u = await User.findById(p.user).lean();
      const email = u.email;
      const last = await Appointment.findOne({ doctor: doc._id })
        .sort({ token: -1 })
        .select("token")
        .lean();
      const token = last ? last.token + 1 : 1;
      const startedAt = new Date(Date.now() - (90 - i * 10) * 60000);
      const endedAt = new Date(startedAt.getTime() + (8 + i * 4) * 60000);
      await Appointment.create({
        doctor: doc._id,
        patientEmail: email,
        patientName: u.name,
        patientAge: 18 + ((i * 7 + doctors.indexOf(doc)) % 50),
        token,
        status: "completed",
        startedAt,
        endedAt,
        durationMin: Math.max(1, Math.round((endedAt - startedAt) / 60000)),
        rxMeds: i === 0 ? "Paracetamol" : i === 1 ? "Amoxicillin" : "Ibuprofen",
        rxDosage: i === 0 ? "500mg" : i === 1 ? "250mg" : "400mg",
        rxDuration: "5 days",
        rxNotes: "Take after food"
      });
    }
    // no in-progress at start of day; doctors control availability to start sessions
    // seed queued to simulate capacity near limits:
    // doctor 0 -> 20 total for today, doctor 1 -> 19, doctor 2 -> 18, others -> 6
    const target = idx === 0 ? 20 : idx === 1 ? 19 : idx === 2 ? 18 : 6;
    const existingCount = await Appointment.countDocuments({ doctor: doc._id, createdAt: { $gte: new Date(new Date().setHours(0,0,0,0)) } });
    const toAdd = Math.max(0, target - existingCount);
    for (let i = 0; i < toAdd; i++) {
      const p = patients[(i + 4 + doctors.indexOf(doc)) % patients.length];
      const u = await User.findById(p.user).lean();
      const email = u.email;
      const last = await Appointment.findOne({ doctor: doc._id })
        .sort({ token: -1 })
        .select("token")
        .lean();
      const token = last ? last.token + 1 : 1;
      const payload = {
        doctor: doc._id,
        patientEmail: email,
        patientName: u.name,
        patientAge: 20 + ((i * 5 + doctors.indexOf(doc)) % 40),
        priority: i === 0 ? "emergency" : "normal",
        token,
        status: i % 7 === 6 ? "cancelled" : "queued",
        createdAt: new Date(),
      };
      await Appointment.create(payload);
    }
  }
  const users = await User.countDocuments();
  const docs = await Doctor.countDocuments();
  const pats = await Patient.countDocuments();
  const beds = await Resource.countDocuments({ type: "bed" });
  const vents = await Resource.countDocuments({ type: "ventilator" });
  const oxy = await Resource.countDocuments({ type: "oxygen" });
  console.log(
    `Seed completed: users=${users}, doctors=${docs}, patients=${pats}, beds=${beds}, ventilators=${vents}, oxygen=${oxy}`,
  );
  await mongoose.disconnect();
}

if (process.argv[1] && process.argv[1].endsWith("seed.js")) {
  main().catch(async (e) => {
    console.error(e);
    await mongoose.disconnect();
    process.exit(1);
  });
}

export default main;
