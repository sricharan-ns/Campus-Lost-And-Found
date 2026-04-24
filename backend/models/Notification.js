import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['item_reported', 'claim_submitted', 'claim_approved', 'claim_rejected', 'found_report', 'item_deleted', 'comment_added', 'general'],
      default: 'general',
    },
    read: {
      type: Boolean,
      default: false,
    },
    item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
