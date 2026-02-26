import mongoose from 'mongoose';

const ResourceSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['bed', 'oxygen', 'ventilator'], index: true },
    subtype: { type: String }, 
    status: { type: String, enum: ['available', 'occupied', 'maintenance'], default: 'available', index: true },
    quantity: { type: Number, default: 1 },
    metadata: {}
  },
  { timestamps: true }
);

const Resource = mongoose.model('Resource', ResourceSchema);
export default Resource;
