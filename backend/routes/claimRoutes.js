import express from 'express';
import {
  submitClaim,
  getAdminClaims,
  getUserClaims,
  approveClaim,
  rejectClaim,
  getClaimedItems,
  addClaimComment,
} from '../controllers/claimController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/').post(protect, submitClaim);
router.route('/me').get(protect, getUserClaims);
router.route('/admin').get(protect, admin, getAdminClaims);
router.route('/admin/claimed-items').get(protect, admin, getClaimedItems);
router.route('/admin/approve/:id').put(protect, admin, approveClaim);
router.route('/admin/reject/:id').put(protect, admin, rejectClaim);
router.route('/admin/comment/:id').post(protect, admin, addClaimComment);

export default router;
