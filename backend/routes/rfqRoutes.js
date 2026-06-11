import express from 'express';
import { createRFQ, aiGenerateRFQContents, publishRFQ, getRFQs, getRFQById } from '../controllers/rfqController.js';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('admin', 'procurement_officer'), createRFQ)
  .get(protect, getRFQs);

router.post('/ai-generate', protect, authorize('admin', 'procurement_officer'), aiGenerateRFQContents);
router.post('/:id/publish', protect, authorize('admin', 'procurement_officer'), publishRFQ);
router.route('/:id').get(protect, getRFQById);

export default router;
