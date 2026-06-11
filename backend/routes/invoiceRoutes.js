import express from 'express';
import { generateInvoice, getInvoices, downloadInvoicePDF, emailInvoicePDF, processInvoiceOCR } from '../controllers/invoiceController.js';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.route('/')
  .post(protect, authorize('vendor'), generateInvoice)
  .get(protect, getInvoices);

router.get('/:id/download', protect, downloadInvoicePDF);
router.post('/:id/send-email', protect, emailInvoicePDF);

// OCR processing route (receives invoice PDF/image upload)
router.post('/ocr', protect, authorize('admin', 'procurement_officer'), upload.single('file'), processInvoiceOCR);

export default router;
