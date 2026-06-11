import express from 'express';
import { generatePO, getPurchaseOrders, updatePOStatus, downloadPOPDF } from '../controllers/poController.js';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('admin', 'procurement_officer'), generatePO)
  .get(protect, getPurchaseOrders);

router.put('/:id/status', protect, updatePOStatus);
router.get('/:id/download', protect, downloadPOPDF);

export default router;
