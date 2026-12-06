import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'provider', 'admin'], required: true },
    walletBalance: { type: Number, default: 0, min: 0 }, // PKR, simulated
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
