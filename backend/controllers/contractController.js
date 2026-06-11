import Contract from '../models/Contract.js';
import Vendor from '../models/Vendor.js';
import ActivityLog from '../models/ActivityLog.js';
import { createNotification } from '../services/notificationService.js';

// @desc    Create a new Vendor Contract
// @route   POST /api/contracts
// @access  Private/ProcurementOfficer
export const createContract = async (req, res) => {
  const { contractNumber, vendorId, startDate, endDate, value } = req.body;

  try {
    const contractExists = await Contract.findOne({ contractNumber });
    if (contractExists) {
      return res.status(400).json({ message: 'Contract Number already registered' });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const contract = await Contract.create({
      contractNumber,
      vendorId,
      startDate,
      endDate,
      value,
      status: 'active'
    });

    await ActivityLog.create({
      userId: req.user._id,
      action: 'CONTRACT_CREATED',
      details: `Created contract ${contractNumber} for vendor ${vendor.companyName} valued at ₹${value.toLocaleString()}`
    });

    res.status(201).json(contract);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all Contracts
// @route   GET /api/contracts
// @access  Private
export const getContracts = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'vendor') {
      query = { vendorId: req.user.vendorId };
    }

    const contracts = await Contract.find(query)
      .populate('vendorId', 'companyName category gstNumber email')
      .sort({ endDate: 1 });

    res.json(contracts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Check and trigger Contract Expiry Warnings (Admin/Officer trigger or cron job simulated)
// @route   POST /api/contracts/check-expirations
// @access  Private/ProcurementOfficer
export const checkContractExpirations = async (req, res) => {
  try {
    const today = new Date();
    const alertThreshold = new Date();
    alertThreshold.setDate(today.getDate() + 30); // 30 days notice

    // Find active contracts ending within 30 days
    const expiringContracts = await Contract.find({
      status: 'active',
      endDate: { $gte: today, $lte: alertThreshold }
    }).populate('vendorId');

    for (const contract of expiringContracts) {
      // Create notification for creator/officer
      await createNotification(
        req.user._id,
        `Contract Alert: Contract #${contract.contractNumber} with ${contract.vendorId.companyName} is expiring on ${contract.endDate.toLocaleDateString()} (within 30 days).`,
        'contract'
      );
    }

    res.json({ message: `Scanned active contracts. Triggered alerts for ${expiringContracts.length} expiring items.` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
