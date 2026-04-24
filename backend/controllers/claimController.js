import Claim from '../models/Claim.js';
import Item from '../models/Item.js';
import ClaimedItem from '../models/ClaimedItem.js';
import Notification from '../models/Notification.js';

// ─── SUBMIT CLAIM / FOUND REPORT ─────────────────────────────────────────────
// @route   POST /api/claims
// @access  Private
export const submitClaim = async (req, res) => {
  try {
    const { item_id } = req.body;

    if (!item_id) return res.status(400).json({ message: 'item_id is required' });

    // Populate phone too so we can share contact details for found_reports
    const item = await Item.findById(item_id).populate('user_id', 'name email phone');
    if (!item) return res.status(404).json({ message: 'Item not found' });

    if (item.status === 'Resolved') {
      return res.status(400).json({ message: 'This item has already been resolved' });
    }

    if (item.user_id._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot submit a report for an item you reported' });
    }

    const existingClaim = await Claim.findOne({ item_id, user_id: req.user._id });
    if (existingClaim) {
      return res.status(400).json({ message: 'You have already submitted a report for this item' });
    }

    // Determine type: 'found_report' when a user says they found a Lost item
    const claimType = item.status === 'Lost' ? 'found_report' : 'claim';

    const claim = await new Claim({
      item_id,
      user_id: req.user._id,
      status: 'Pending',
      type: claimType,
    }).save();

    if (claimType === 'found_report') {
      // ── Direct connection: share contact info between both parties ──
      const finder   = req.user;           // name, email, phone (from auth middleware)
      const reporter = item.user_id;       // name, email, phone (from populate above)

      const finderContact   = `${finder.email}${finder.phone   ? ' | ' + finder.phone   : ''}`;
      const reporterContact = `${reporter.email}${reporter.phone ? ' | ' + reporter.phone : ''}`;

      // Notify the person who LOST the item
      await Notification.create({
        user_id: reporter._id,
        message: `Great news! ${finder.name} says they found your "${item.name}". Reach them directly: ${finderContact}.`,
        type: 'found_report',
        item_id: item._id,
      });

      // Notify the FINDER
      await Notification.create({
        user_id: req.user._id,
        message: `Your report was sent to ${reporter.name}, who lost "${item.name}". Their contact: ${reporterContact}. Please coordinate to return the item.`,
        type: 'found_report',
        item_id: item._id,
      });

    } else {
      // ── Normal claim on a Found item — goes through admin review ──

      // Notify item reporter
      await Notification.create({
        user_id: item.user_id._id,
        message: `Someone has submitted a claim for your item "${item.name}". An admin will review it shortly.`,
        type: 'claim_submitted',
        item_id: item._id,
      });

      // Notify claimer
      await Notification.create({
        user_id: req.user._id,
        message: `Your claim for "${item.name}" has been submitted and is pending admin review.`,
        type: 'claim_submitted',
        item_id: item._id,
      });
    }

    res.status(201).json(claim);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};


// ─── GET USER CLAIMS ──────────────────────────────────────────────────────────
// @route   GET /api/claims/me
// @access  Private
export const getUserClaims = async (req, res) => {
  try {
    const claims = await Claim.find({ user_id: req.user._id })
      .populate('item_id', 'name category image status')
      .sort({ createdAt: -1 });
    res.json(claims);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── GET ALL CLAIMS (ADMIN) ───────────────────────────────────────────────────
// @route   GET /api/claims/admin
// @access  Private/Admin
export const getAdminClaims = async (req, res) => {
  try {
    const claims = await Claim.find()
      .populate('user_id', 'name email phone')
      .populate('item_id', 'name category image status location description')
      .sort({ createdAt: -1 });
    res.json(claims);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── APPROVE CLAIM ────────────────────────────────────────────────────────────
// @route   PUT /api/claims/admin/approve/:id
// @access  Private/Admin
export const approveClaim = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    if (claim.status !== 'Pending') {
      return res.status(400).json({ message: `Claim is already ${claim.status}` });
    }

    const item = await Item.findById(claim.item_id);
    if (!item) return res.status(404).json({ message: 'Associated item not found' });

    claim.status = 'Approved';
    await claim.save();

    item.status = 'Resolved';
    await item.save();

    // Archive in ClaimedItems
    await ClaimedItem.create({
      item_id: item._id,
      itemName: item.name,
      itemCategory: item.category,
      itemDescription: item.description,
      itemImage: item.image || '',
      itemLocation: item.location,
      claimer_id: claim.user_id,
      reporter_id: item.user_id,
      claim_id: claim._id,
      claimType: claim.type || 'claim',
    });

    // Auto-reject all other pending claims for this item
    await Claim.updateMany(
      { item_id: item._id, _id: { $ne: claim._id }, status: 'Pending' },
      { status: 'Rejected' }
    );

    // Notify claimer — link to the item so they can navigate to it
    await Notification.create({
      user_id: claim.user_id,
      message: `Your claim for "${item.name}" has been APPROVED. Please collect it from the admin office with your ID.`,
      type: 'claim_approved',
      item_id: item._id,
    });

    // Notify reporter — link to the item
    await Notification.create({
      user_id: item.user_id,
      message: `Your reported item "${item.name}" has been successfully returned to its owner.`,
      type: 'claim_approved',
      item_id: item._id,
    });

    res.json({ message: 'Claim approved successfully', claim });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── REJECT CLAIM ─────────────────────────────────────────────────────────────
// @route   PUT /api/claims/admin/reject/:id
// @access  Private/Admin
export const rejectClaim = async (req, res) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    if (claim.status !== 'Pending') {
      return res.status(400).json({ message: `Claim is already ${claim.status}` });
    }

    const item = await Item.findById(claim.item_id);

    claim.status = 'Rejected';
    await claim.save();

    // Notify claimer — link to item so they can see it's still available
    await Notification.create({
      user_id: claim.user_id,
      message: `Your claim for "${item?.name || 'the item'}" has been REJECTED. The item remains available. Contact admin for more info.`,
      type: 'claim_rejected',
      item_id: item?._id || null,
    });

    res.json({ message: 'Claim rejected', claim });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── GET CLAIMED ITEMS (ADMIN) ────────────────────────────────────────────────
// @route   GET /api/claims/admin/claimed-items
// @access  Private/Admin
export const getClaimedItems = async (req, res) => {
  try {
    const claimedItems = await ClaimedItem.find()
      .populate('claimer_id', 'name email')
      .populate('reporter_id', 'name email')
      .sort({ claimedAt: -1 });
    res.json(claimedItems);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── ADD ADMIN COMMENT ON CLAIM ───────────────────────────────────────────────
// @desc    Admin adds a comment to a claim (e.g. request verification docs)
//          and notifies the claimant via the notification system.
// @route   POST /api/claims/admin/comment/:id
// @access  Private/Admin
export const addClaimComment = async (req, res) => {
  try {
    const { comment } = req.body;

    if (!comment || !comment.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const claim = await Claim.findById(req.params.id)
      .populate('user_id', 'name email')
      .populate('item_id', 'name _id');

    if (!claim) return res.status(404).json({ message: 'Claim not found' });

    // Persist comment on the claim document
    claim.adminComment     = comment.trim();
    claim.adminCommentedAt = new Date();
    await claim.save();

    // Notify the claimant
    await Notification.create({
      user_id: claim.user_id._id,
      message: `Admin note on your claim for "${claim.item_id?.name || 'the item'}": ${comment.trim()}`,
      type:    'comment_added',
      item_id: claim.item_id?._id || null,
    });

    res.json({
      message:          'Comment sent to user successfully',
      adminComment:     claim.adminComment,
      adminCommentedAt: claim.adminCommentedAt,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
