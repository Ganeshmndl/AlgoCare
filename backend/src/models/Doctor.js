import mongoose from 'mongoose';

const DoctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    department: { type: String },
    specialty: { type: String },
    education: { type: String },
    educationItems: [
      {
        degree: String,
        years: Number,
        institution: String
      }
    ],
    workingHours: {
      // simple representation e.g., { start: "09:00", end: "17:00", days: [1,2,3,4,5] }
      start: String,
      end: String,
      days: [Number]
    },
  room: { type: String },
  unit: { type: String },
  slots: [
    {
      date: Date,
      start: String,
      end: String,
      booked: { type: Boolean, default: false },
      bookedBy: { type: String },
      priceBase: { type: Number, default: 0 },
      priceGst: { type: Number, default: 0 },
      priceTotal: { type: Number, default: 0 },
      currency: { type: String, default: 'INR' }
    }
  ],
    available: { type: Boolean, default: false },
  currentToken: { type: Number, default: 0 },
  opdFee: { type: Number, default: 0 },
  appointmentFee: { type: Number, default: 0 }
  },
  { timestamps: true }
);

const Doctor = mongoose.model('Doctor', DoctorSchema);
export default Doctor;
