import Approval from '../models/Approval.js';
import RFQ from '../models/RFQ.js';
import Quotation from '../models/Quotation.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import { createNotification } from '../services/notificationService.js';

// @desc    Submit quotation for approval (Procurement Officer)
// @route   POST /api/approvals/submit
// @access  Private/ProcurementOfficer
export const submitForApproval = async (req, res) => {
  const { rfqId, quotationId } = req.body;

  try {
    const rfq = await RFQ.findById(rfqId);
    const quotation = await Quotation.findById(quotationId);

    if (!rfq || !quotation) {
      return res.status(404).json({ message: 'RFQ or Quotation not found' });
    }

    // Check if there is already an active approval workflow
    let approval = await Approval.findOne({ rfqId, quotationId });
    if (approval) {
      approval.status = 'pending';
      approval.currentLevel = 1;
      approval.history = [];
      await approval.save();
    } else {
      approval = await Approval.create({
        rfqId,
        quotationId,
        currentLevel: 1,
        maxLevels: 3,
        status: 'pending'
      });
    }

    // Set RFQ and Quotation statuses
    rfq.status = 'closed';
    await rfq.save();

    quotation.status = 'under_review';
    await quotation.save();

    await ActivityLog.create({
      userId: req.user._id,
      action: 'APPROVAL_WORKFLOW_INITIATED',
      details: `Submitted quotation ${quotationId} for RFQ ${rfq.title} to Approval Workflow.`
    });

    // Notify Level 1 Approvers (Managers)
    const managers = await User.find({ role: 'manager' });
    for (const mgr of managers) {
      await createNotification(
        mgr._id,
        `Approval Request: Level 1 approval required for RFQ: ${rfq.title}`,
        'approval'
      );
    }

    res.status(201).json(approval);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Perform Approval Action (Approve, Reject, Changes Requested)
// @route   POST /api/approvals/:id/action
// @access  Private
export const performApprovalAction = async (req, res) => {
  const { action, comments } = req.body; // 'approved', 'rejected', 'changes_requested'
  const approvalId = req.params.id;

  try {
    const approval = await Approval.findById(approvalId).populate('rfqId').populate('quotationId');
    if (!approval) {
      return res.status(404).json({ message: 'Approval workflow not found' });
    }

    if (approval.status !== 'pending') {
      return res.status(400).json({ message: 'Workflow is not in pending state' });
    }

    // Role check mapping to levels:
    // currentLevel 1: Manager
    // currentLevel 2: Finance (Procurement Officer / Admin can mock level 2, or Admin)
    // currentLevel 3: Admin
    const userRole = req.user.role;
    const currentLevel = approval.currentLevel;

    if (currentLevel === 1 && userRole !== 'manager' && userRole !== 'admin') {
      return res.status(403).json({ message: 'Level 1 approval requires Manager role' });
    }
    if (currentLevel === 2 && userRole !== 'procurement_officer' && userRole !== 'admin') {
      // Allow procurement officer or admin to sign off on Level 2 (Finance)
      return res.status(403).json({ message: 'Level 2 approval requires Finance/Procurement role' });
    }
    if (currentLevel === 3 && userRole !== 'admin') {
      return res.status(403).json({ message: 'Level 3 approval requires Admin role' });
    }

    // Add entry to history
    approval.history.push({
      approvedBy: req.user._id,
      level: currentLevel,
      comments,
      action
    });

    if (action === 'rejected') {
      approval.status = 'rejected';
      approval.quotationId.status = 'rejected';
      await approval.quotationId.save();

      // Notify owner (officer who created RFQ)
      await createNotification(
        approval.rfqId.createdBy,
        `Approval Rejected: Quotation for RFQ ${approval.rfqId.title} was rejected by ${req.user.name}`,
        'approval'
      );
    } else if (action === 'changes_requested') {
      approval.status = 'changes_requested';
      approval.quotationId.status = 'submitted'; // send back
      await approval.quotationId.save();

      await createNotification(
        approval.rfqId.createdBy,
        `Changes Requested: Quotation for RFQ ${approval.rfqId.title} requires modifications. Remarks: ${comments}`,
        'approval'
      );
    } else if (action === 'approved') {
      if (currentLevel < approval.maxLevels) {
        // Advance to next level
        approval.currentLevel += 1;
        
        // Notify next level users
        let nextRole = 'manager';
        if (approval.currentLevel === 2) nextRole = 'procurement_officer';
        if (approval.currentLevel === 3) nextRole = 'admin';

        const nextApprovers = await User.find({ role: nextRole });
        for (const app of nextApprovers) {
          await createNotification(
            app._id,
            `Approval Request: Level ${approval.currentLevel} approval required for RFQ: ${approval.rfqId.title}`,
            'approval'
          );
        }
      } else {
        // Fully approved!
        approval.status = 'approved';
        approval.quotationId.status = 'approved';
        await approval.quotationId.save();

        // Trigger automatic PO generation handler in poController (or notify officer)
        await createNotification(
          approval.rfqId.createdBy,
          `Workflow Completed: Quotation for RFQ ${approval.rfqId.title} is fully approved! PO ready for generation.`,
          'approval'
        );
      }
    }

    await approval.save();

    await ActivityLog.create({
      userId: req.user._id,
      action: `APPROVAL_LEVEL_${currentLevel}_${action.toUpperCase()}`,
      details: `Level ${currentLevel} review performed by ${req.user.name}. Action: ${action}`
    });

    res.json(approval);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all approvals pending or completed
// @route   GET /api/approvals
// @access  Private
export const getApprovals = async (req, res) => {
  try {
    let query = {};
    
    // Non-admins only see relevant items
    if (req.user.role === 'manager') {
      query = { status: 'pending', currentLevel: 1 };
    } else if (req.user.role === 'procurement_officer') {
      query = { status: 'pending', currentLevel: 2 };
    }

    const approvals = await Approval.find(query)
      .populate('rfqId')
      .populate('quotationId')
      .populate({
        path: 'quotationId',
        populate: { path: 'vendorId' }
      })
      .sort({ createdAt: -1 });

    res.json(approvals);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
