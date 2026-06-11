import express from 'express';
import { submitQuotation, getQuotationsForRFQ, compareQuotationsAI } from '../controllers/quotationController.js';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('vendor'), submitQuotation);

router.get('/rfq/:rfqId', protect, getQuotationsForRFQ);
router.get('/rfq/:rfqId/compare', protect, authorize('admin', 'procurement_officer'), compareQuotationsAI);

export default router;
