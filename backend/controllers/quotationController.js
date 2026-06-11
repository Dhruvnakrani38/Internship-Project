import Quotation from '../models/Quotation.js';
import RFQ from '../models/RFQ.js';
import Vendor from '../models/Vendor.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { analyzeQuotations } from '../services/ai/quotationAnalysisService.js';
import { detectProcurementAnomalies } from '../services/ai/anomalyDetectionService.js';
import { createNotification } from '../services/notificationService.js';

// @desc    Submit a quotation (Vendors only)
// @route   POST /api/quotations
// @access  Private/Vendor
export const submitQuotation = async (req, res) => {
  const { rfqId, pricing, deliveryTimeline, notes } = req.body;

  if (!req.user.vendorId) {
    return res.status(400).json({ message: 'User is not associated with a Vendor profile' });
  }

  try {
    const rfq = await RFQ.findById(rfqId);
    if (!rfq) {
      return res.status(404).json({ message: 'RFQ not found' });
    }

    if (rfq.status !== 'published') {
      return res.status(400).json({ message: 'RFQ is not accepting submissions' });
    }

    // Check if vendor is assigned to this RFQ
    if (!rfq.assignedVendors.includes(req.user.vendorId)) {
      return res.status(403).json({ message: 'You are not invited to submit a quote for this RFQ' });
    }

    // Check for existing quotation (if exists, update it/increment version)
    let quotation = await Quotation.findOne({ rfqId, vendorId: req.user.vendorId });

    if (quotation) {
      quotation.pricing = pricing;
      quotation.deliveryTimeline = deliveryTimeline;
      quotation.notes = notes;
      quotation.version += 1;
      await quotation.save();
    } else {
      quotation = await Quotation.create({
        rfqId,
        vendorId: req.user.vendorId,
        pricing,
        deliveryTimeline,
        notes,
        status: 'submitted'
      });
    }

    // Run AI Anomaly Detection in background or include in response
    const anomalyResult = await detectProcurementAnomalies(quotation, rfq);

    await ActivityLog.create({
      userId: req.user._id,
      action: 'QUOTATION_SUBMITTED',
      details: `Vendor submitted quotation for RFQ: ${rfq.title}. Anomaly Flag: ${anomalyResult.isAnomaly}`
    });

    // Notify procurement officers
    const officers = await User.find({ role: 'procurement_officer' });
    const vendor = await Vendor.findById(req.user.vendorId);
    for (const off of officers) {
      await createNotification(
        off._id,
        `New Quotation submitted by ${vendor.companyName} for RFQ: ${rfq.title}`,
        'quotation'
      );
    }

    res.status(201).json({
      quotation,
      anomalies: anomalyResult
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get quotations for a specific RFQ
// @route   GET /api/quotations/rfq/:rfqId
// @access  Private
export const getQuotationsForRFQ = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.rfqId);
    if (!rfq) {
      return res.status(404).json({ message: 'RFQ not found' });
    }

    // Auth check: vendors can only see their own quote
    let query = { rfqId: req.params.rfqId };
    if (req.user.role === 'vendor') {
      query.vendorId = req.user.vendorId;
    }

    const quotations = await Quotation.find(query).populate('vendorId', 'companyName vendorScore deliveryScore costScore qualityScore riskScore');
    res.json(quotations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Analyze / Compare quotations for an RFQ using AI
// @route   GET /api/quotations/rfq/:rfqId/compare
// @access  Private/ProcurementOfficer
export const compareQuotationsAI = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.rfqId);
    if (!rfq) {
      return res.status(404).json({ message: 'RFQ not found' });
    }

    const quotations = await Quotation.find({ rfqId: req.params.rfqId });
    if (quotations.length === 0) {
      return res.status(400).json({ message: 'No quotations found to compare' });
    }

    const analysis = await analyzeQuotations(rfq, quotations);
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
