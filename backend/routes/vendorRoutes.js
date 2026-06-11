import express from 'express';
import { createVendor, getVendors, getAIRecommendedVendors, updateVendorStatus, getVendorById } from '../controllers/vendorController.js';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('admin', 'procurement_officer'), createVendor)
  .get(protect, getVendors);

router.get('/recommendations', protect, getAIRecommendedVendors);

router.route('/:id')
  .get(protect, getVendorById);

router.put('/:id/status', protect, authorize('admin'), updateVendorStatus);

export default router;
