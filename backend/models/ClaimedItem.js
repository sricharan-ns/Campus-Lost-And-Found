import mongoose from 'mongoose';

const claimedItemSchema = new mongoose.Schema(
  {
    item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
    },
    // Snapshot of item data so we retain it even if source is modified
    itemName: { type: String, required: true },
    itemCategory: { type: String, required: true },
    itemDescription: { type: String },
    itemImage: { type: String },
    itemLocation: { type: String },

    claimer_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reporter_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    claim_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Claim',
      required: true,
    },
    claimedAt: {
      type: Date,
      default: Date.now,
    },
    // Track whether this was a normal 'claim' (Found item) or 'found_report' (Lost item)
    claimType: {
      type: String,
      enum: ['claim', 'found_report'],
      default: 'claim',
    },
    // Auto-delete date: 3 months from claim date
    deleteAt: {
      type: Date,
      default: () => {
        const d = new Date();
        d.setMonth(d.getMonth() + 3);
        return d;
      },
    },
  },
  {
    timestamps: true,
  }
);

const ClaimedItem = mongoose.model('ClaimedItem', claimedItemSchema);

export default ClaimedItem;
