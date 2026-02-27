import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: false,
      sparse: true,
      unique: true,
      index: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
        },
        message: "Invalid email format",
      },
    },
    phone: {
      type: String,
      sparse: true,
      unique: true,
      index: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^\d{6,15}$/.test(v);
        },
        message: "Invalid phone format",
      },
    },
    countryCode: {
      type: String,
      default: "+91",
      validate: {
        validator: function (v) {
          return /^\+\d{1,3}$/.test(v);
        },
        message: "Invalid country code",
      },
    },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["patient", "doctor", "admin"],
      required: true,
    },
    name: { type: String, required: true },
  },
  { timestamps: true },
);

UserSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.passwordHash);
};

UserSchema.statics.hashPassword = async function (password) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
};

const User = mongoose.model("User", UserSchema);
export default User;
