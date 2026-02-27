import mongoose from "mongoose";

const PatientSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    age: Number,
    gender: String,
    isSenior: { type: Boolean, default: false, index: true }, // Auto-marked if age >= 60 during OPD ticket generation
    historyIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Appointment" }],
  },
  { timestamps: true },
);

const Patient = mongoose.model("Patient", PatientSchema);
export default Patient;
