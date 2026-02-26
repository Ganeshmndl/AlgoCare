import mongoose from 'mongoose';

const AppointmentSchema = new mongoose.Schema(
  {
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
    patientEmail: { type: String, required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
    patientName: { type: String },
    patientAge: { type: Number },
    priority: { type: String, enum: ['normal', 'emergency'], default: 'normal', index: true },
    token: { type: Number, required: true },
    status: { type: String, enum: ['queued', 'in_progress', 'completed', 'cancelled'], default: 'queued', index: true },
    startedAt: Date,
    endedAt: Date,
    durationMin: Number,
    prescription: String,
    rxMeds: String,
    rxDosage: String,
    rxDuration: String,
    rxNotes: String,
    pausedAt: Date,
    pauseMs: { type: Number, default: 0 },
    feeBase: { type: Number, default: 0 },
    feeGst: { type: Number, default: 0 },
    feeTotal: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    priceType: { type: String, enum: ['opd','appointment'], default: 'opd' }
  },
  { timestamps: true }
);

AppointmentSchema.index({ patientEmail: 1, createdAt: -1 });
AppointmentSchema.index({ doctor: 1, status: 1, createdAt: -1 });

const Appointment = mongoose.model('Appointment', AppointmentSchema);
export default Appointment;
