import Vendor from '../models/Vendor.js';
import User from '../models/User.js';
import { getAIRecommendations } from '../services/ai/vendorRecommendationService.js';
import ActivityLog from '../models/ActivityLog.js';

// @desc    Register a new vendor (Admin or signup)
// @route   POST /api/vendors
// @access  Private/Admin
export const createVendor = async (req, res) => {
  const { companyName, category, gstNumber, contactName, phone, email, address } = req.body;

  try {
    const gstExists = await Vendor.findOne({ gstNumber });
    if (gstExists) {
      return res.status(400).json({ message: 'GST Number already registered' });
    }

    const emailExists = await Vendor.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const vendor = await Vendor.create({
      companyName,
      category,
      gstNumber,
      contactName,
      phone,
      email,
      address,
      status: 'active' // admin created is active immediately
    });

    await ActivityLog.create({
      userId: req.user._id,
      action: 'VENDOR_CREATED',
      details: `Registered vendor ${companyName} (${category})`
    });

    res.status(201).json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all vendors with filtering
// @route   GET /api/vendors
// @access  Private
export const getVendors = async (req, res) => {
  const { category, search } = req.query;
  let query = {};

  if (category) {
    query.category = category;
  }

  if (search) {
    query.$or = [
      { companyName: { $regex: search, $options: 'i' } },
      { contactName: { $regex: search, $options: 'i' } },
      { gstNumber: { $regex: search, $options: 'i' } }
    ];
  }

  try {
    const vendors = await Vendor.find(query);
    res.json(vendors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get AI recommendation list by category
// @route   GET /api/vendors/recommendations
// @access  Private
export const getAIRecommendedVendors = async (req, res) => {
  const { category } = req.query;

  if (!category) {
    return res.status(400).json({ message: 'Category parameter is required' });
  }

  try {
    const recommendations = await getAIRecommendations(category);
    res.json(recommendations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update Vendor Status
// @route   PUT /api/vendors/:id/status
// @access  Private/Admin
export const updateVendorStatus = async (req, res) => {
  const { status } = req.body;

  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    vendor.status = status;
    await vendor.save();

    await ActivityLog.create({
      userId: req.user._id,
      action: 'VENDOR_STATUS_UPDATED',
      details: `Updated status of ${vendor.companyName} to ${status}`
    });

    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single vendor by ID
// @route   GET /api/vendors/:id
// @access  Private
export const getVendorById = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json(vendor);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
