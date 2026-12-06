import mongoose from 'mongoose';

const txSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['topup', 'payment', 'refund'], required: true },
    amount: { type: Number, required: true, min: 1 },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    key: String, // Idempotency-Key supplied by the client
    balanceAfter: Number,
    reference: { type: String, required: true },
  },
  { timestamps: true }
);

// Same client + same key can only ever create one transaction (no double charge on retry).
txSchema.index({ user: 1, key: 1 }, { unique: true, partialFilterExpression: { key: { $type: 'string' } } });
// A booking can be paid exactly once.
txSchema.index({ booking: 1 }, { unique: true, partialFilterExpression: { type: 'payment' } });

export default mongoose.model('Transaction', txSchema);
