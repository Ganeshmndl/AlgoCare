import mongoose from 'mongoose';

const PatientSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    age: Number,
    gender: String,
    phone: String,
    address: String,
    historyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' }]
  },
  { timestamps: true }
);

const Patient = mongoose.model('Patient', PatientSchema);
export default Patient;

