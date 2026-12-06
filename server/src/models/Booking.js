import mongoose from 'mongoose';

export const STATUSES = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: { type: String, unique: true, required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: { type: String, required: true },
    category: { type: String, required: true, index: true },
    area: { type: String, required: true, index: true },
    address: { type: String, required: true, maxlength: 250 },
    scheduledAt: { type: Date, required: true },
    notes: { type: String, maxlength: 500 },
    price: { type: Number, required: true, min: 0 },
    status: { type: String, enum: STATUSES, default: 'Requested', index: true },
    paid: { type: Boolean, default: false },
    paidAt: Date,
  },
  { timestamps: true }
);

export default mongoose.model('Booking', bookingSchema);
