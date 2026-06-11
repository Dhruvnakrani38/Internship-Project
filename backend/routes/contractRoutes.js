import express from 'express';
import { createContract, getContracts, checkContractExpirations } from '../controllers/contractController.js';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('admin', 'procurement_officer'), createContract)
  .get(protect, getContracts);

router.post('/check-expirations', protect, authorize('admin', 'procurement_officer'), checkContractExpirations);

export default router;
