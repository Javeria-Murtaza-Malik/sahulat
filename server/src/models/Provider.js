import mongoose from 'mongoose';

const providerSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    category: { type: String, required: true, index: true },
    areas: [String],
    bio: { type: String, maxlength: 500 },
    documents: [{ url: String, originalName: String, storage: { type: String, enum: ['local', 'cloudinary'] }, key: String }],
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
    reviewNote: String,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('Provider', providerSchema);
