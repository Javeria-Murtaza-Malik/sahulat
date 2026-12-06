import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  category: { type: String, required: true, index: true },
  description: String,
  basePrice: { type: Number, required: true, min: 0 },
  active: { type: Boolean, default: true },
});

export default mongoose.model('Service', serviceSchema);
