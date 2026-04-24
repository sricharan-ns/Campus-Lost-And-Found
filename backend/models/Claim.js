import mongoose from 'mongoose';

const claimSchema = new mongoose.Schema(
  {
    item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    // 'claim'        → user claims ownership of a Found item
    // 'found_report' → user says they found a Lost item (direct connection)
    type: {
      type: String,
      enum: ['claim', 'found_report'],
      default: 'claim',
    },
    // Admin comment left on this claim (e.g. requesting verification docs)
    adminComment: {
      type: String,
      default: null,
    },
    adminCommentedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Claim = mongoose.model('Claim', claimSchema);

export default Claim;
