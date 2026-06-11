import PurchaseOrder from '../models/PurchaseOrder.js';
import Quotation from '../models/Quotation.js';
import RFQ from '../models/RFQ.js';
import Vendor from '../models/Vendor.js';
import ActivityLog from '../models/ActivityLog.js';
import User from '../models/User.js';
import { generatePOorInvoicePDF } from '../utils/pdfGenerator.js';
import { createNotification } from '../services/notificationService.js';
import path from 'path';

// @desc    Generate a Purchase Order from approved Quotation
// @route   POST /api/purchase-orders/generate
// @access  Private/ProcurementOfficer
export const generatePO = async (req, res) => {
  const { quotationId } = req.body;

  try {
    const quotation = await Quotation.findById(quotationId).populate('vendorId').populate('rfqId');
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }

    if (quotation.status !== 'approved') {
      return res.status(400).json({ message: 'Purchase orders can only be generated from approved quotations' });
    }

    // Check if PO already exists
    const poExists = await PurchaseOrder.findOne({ quotationId });
    if (poExists) {
      return res.status(400).json({ message: 'Purchase Order already generated for this quotation' });
    }

    // Auto-generate PO number: PO-YYYYMMDD-XXXX (random sequence)
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const poNumber = `PO-${dateStr}-${rand}`;

    const items = quotation.pricing.map(item => ({
      itemDescription: item.itemDescription,
      quantity: quotation.rfqId.items.find(i => i.itemDescription === item.itemDescription)?.quantity || 1,
      pricePerUnit: item.pricePerUnit,
      total: item.total
    }));

    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const taxAmount = Math.round(subtotal * 0.18); // 18% Flat GST
    const totalAmount = subtotal + taxAmount;

    const purchaseOrder = await PurchaseOrder.create({
      poNumber,
      rfqId: quotation.rfqId._id,
      quotationId: quotation._id,
      vendorId: quotation.vendorId._id,
      items,
      subtotal,
      taxAmount,
      totalAmount,
      status: 'sent_to_vendor',
      approvedBy: req.user._id
    });

    await ActivityLog.create({
      userId: req.user._id,
      action: 'PO_GENERATED',
      details: `Generated Purchase Order: ${poNumber} for vendor ${quotation.vendorId.companyName}`
    });

    // Notify Vendor User
    const vendorUser = await User.findOne({ vendorId: quotation.vendorId._id });
    if (vendorUser) {
      await createNotification(
        vendorUser._id,
        `New Purchase Order Received: ${poNumber}. Please review and accept.`,
        'invoice'
      );
    }

    res.status(201).json(purchaseOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all purchase orders
// @route   GET /api/purchase-orders
// @access  Private
export const getPurchaseOrders = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'vendor') {
      query = { vendorId: req.user.vendorId };
    }

    const pos = await PurchaseOrder.find(query)
      .populate('rfqId', 'title category')
      .populate('vendorId', 'companyName email contactName gstNumber')
      .sort({ createdAt: -1 });

    res.json(pos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update PO status (e.g. Vendor Accepts/Delivers)
// @route   PUT /api/purchase-orders/:id/status
// @access  Private
export const updatePOStatus = async (req, res) => {
  const { status } = req.body; // 'accepted', 'delivered', 'cancelled'

  try {
    const po = await PurchaseOrder.findById(req.params.id).populate('vendorId');
    if (!po) {
      return res.status(404).json({ message: 'Purchase Order not found' });
    }

    // Role checks
    if (req.user.role === 'vendor' && po.vendorId._id.toString() !== req.user.vendorId.toString()) {
      return res.status(403).json({ message: 'Not authorized to manage this PO' });
    }

    po.status = status;
    await po.save();

    await ActivityLog.create({
      userId: req.user._id,
      action: `PO_STATUS_${status.toUpperCase()}`,
      details: `Updated Purchase Order status to ${status} for ${po.poNumber}`
    });

    // Notify procurement officers
    const officers = await User.find({ role: 'procurement_officer' });
    for (const off of officers) {
      await createNotification(
        off._id,
        `Purchase Order ${po.poNumber} was marked as ${status} by ${po.vendorId.companyName}`,
        'invoice'
      );
    }

    res.json(po);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Download PO as PDF
// @route   GET /api/purchase-orders/:id/download
// @access  Private
export const downloadPOPDF = async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id)
      .populate('vendorId')
      .populate('rfqId');

    if (!po) {
      return res.status(404).json({ message: 'PO not found' });
    }

    const documentData = {
      number: po.poNumber,
      vendor: po.vendorId,
      rfqTitle: po.rfqId.title,
      items: po.items,
      subtotal: po.subtotal,
      taxAmount: po.taxAmount,
      totalAmount: po.totalAmount
    };

    const filename = `PO-${po.poNumber}.pdf`;
    const filepath = await generatePOorInvoicePDF('PO', documentData, filename);

    res.download(filepath, filename);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
