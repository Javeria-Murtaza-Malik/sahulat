import mongoose from 'mongoose';

// Append-only audit trail. Every path that could edit or delete is blocked.
const schema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    changedByRole: String,
    note: { type: String, maxlength: 300 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const block = function (next) {
  next(new Error('Status history is immutable'));
};
[
  'updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne',
  'deleteMany', 'findOneAndDelete', 'findOneAndRemove',
].forEach((op) => schema.pre(op, block));
schema.pre('deleteOne', { document: true, query: true }, block);
schema.pre('save', function (next) {
  if (!this.isNew) return next(new Error('Status history is immutable'));
  next();
});

export default mongoose.model('StatusHistory', schema);
