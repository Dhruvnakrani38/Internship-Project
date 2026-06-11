import RFQ from '../models/RFQ.js';
import Vendor from '../models/Vendor.js';
import ActivityLog from '../models/ActivityLog.js';
import { generateAIRFQ } from '../services/ai/aiRFQGeneratorService.js';
import { createNotification } from '../services/notificationService.js';

// @desc    Create an RFQ manually
// @route   POST /api/rfqs
// @access  Private/ProcurementOfficer
export const createRFQ = async (req, res) => {
  const { title, description, category, items, deadline, assignedVendors } = req.body;

  try {
    const rfq = await RFQ.create({
      title,
      description,
      category,
      items,
      deadline,
      assignedVendors: assignedVendors || [],
      status: 'draft',
      createdBy: req.user._id
    });

    await ActivityLog.create({
      userId: req.user._id,
      action: 'RFQ_DRAFT_CREATED',
      details: `Created draft RFQ: ${title}`
    });

    res.status(201).json(rfq);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Generate RFQ contents using AI
// @route   POST /api/rfqs/ai-generate
// @access  Private/ProcurementOfficer
export const aiGenerateRFQContents = async (req, res) => {
  const { prompt } = req.body;

  if (!prompt) {
    return res.status(400).json({ message: 'Prompt text is required' });
  }

  try {
    const generated = await generateAIRFQ(prompt);
    res.json(generated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Publish RFQ (sends notifications to assigned vendors)
// @route   POST /api/rfqs/:id/publish
// @access  Private/ProcurementOfficer
export const publishRFQ = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.id);
    if (!rfq) {
      return res.status(404).json({ message: 'RFQ not found' });
    }

    rfq.status = 'published';
    await rfq.save();

    await ActivityLog.create({
      userId: req.user._id,
      action: 'RFQ_PUBLISHED',
      details: `Published RFQ: ${rfq.title}`
    });

    // Notify all assigned vendors
    if (rfq.assignedVendors && rfq.assignedVendors.length > 0) {
      const vendors = await Vendor.find({ _id: { $in: rfq.assignedVendors } });
      
      // Need to find matching User profiles for these vendors
      for (const vendor of vendors) {
        // Find User who owns this vendor profile
        const user = await User.findOne({ vendorId: vendor._id });
        if (user) {
          await createNotification(
            user._id,
            `New RFQ Invitation: ${rfq.title}. Deadline is ${new Date(rfq.deadline).toLocaleDateString()}`,
            'rfq'
          );
        }
      }
    }

    res.json(rfq);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get RFQs based on role permissions
// @route   GET /api/rfqs
// @access  Private
export const getRFQs = async (req, res) => {
  try {
    let query = {};

    // If role is vendor, only show RFQs they are assigned to and are published/closed
    if (req.user.role === 'vendor') {
      if (!req.user.vendorId) {
        return res.status(400).json({ message: 'User vendor profile association is missing.' });
      }
      query = {
        assignedVendors: req.user.vendorId,
        status: { $in: ['published', 'closed'] }
      };
    }

    const rfqs = await RFQ.find(query)
      .populate('assignedVendors', 'companyName contactName')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(rfqs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get RFQ by ID
// @route   GET /api/rfqs/:id
// @access  Private
export const getRFQById = async (req, res) => {
  try {
    const rfq = await RFQ.findById(req.params.id)
      .populate('assignedVendors')
      .populate('createdBy', 'name email');

    if (!rfq) {
      return res.status(404).json({ message: 'RFQ not found' });
    }

    // Auth check: if vendor, make sure they are assigned
    if (req.user.role === 'vendor' && !rfq.assignedVendors.some(v => v._id.toString() === req.user.vendorId.toString())) {
      return res.status(403).json({ message: 'Not authorized to view this RFQ' });
    }

    res.json(rfq);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
// Quick import user
import User from '../models/User.js';
