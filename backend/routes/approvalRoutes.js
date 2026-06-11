import express from 'express';
import { submitForApproval, performApprovalAction, getApprovals } from '../controllers/approvalController.js';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';

const router = express.Router();

router.route('/')
  .get(protect, getApprovals);

router.post('/submit', protect, authorize('admin', 'procurement_officer'), submitForApproval);
router.post('/:id/action', protect, authorize('admin', 'manager', 'procurement_officer'), performApprovalAction);

export default router;
