import express from 'express';
import protect from '../middleware/authMiddleware.js';
import authorize from '../middleware/roleMiddleware.js';
import { calculateProcurementHealth } from '../services/procurementHealthService.js';
import { getSpendPredictions } from '../services/ai/spendPredictionService.js';
import { processAssistantMessage } from '../services/ai/procurementAssistantService.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import ProcurementInsight from '../models/ProcurementInsight.js';

const router = express.Router();

// @desc    Get dashboard metrics, health score, and insights
// @route   GET /api/dashboard
// @access  Private
router.get('/dashboard', protect, async (req, res) => {
  try {
    const healthData = await calculateProcurementHealth();
    
    // Get notifications
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10);

    // Get insights (AI insights)
    let insights = await ProcurementInsight.find().sort({ createdAt: -1 }).limit(5);
    
    // If no insights exist, seed a couple of mock insights for the hackathon showcase
    if (insights.length === 0) {
      insights = await ProcurementInsight.create([
        {
          title: 'Contract Expiration Warning',
          description: 'Contract CONT-2026-004 with Global Tech Solutions expires in 28 days. Consider negotiating renewal terms.',
          type: 'contract_expiry',
          severity: 'high'
        },
        {
          title: 'Office Furniture Cost Inflation',
          description: 'Ergonomic furniture prices rose 14% this quarter compared to average historical quotes.',
          type: 'price_inflation',
          severity: 'medium'
        },
        {
          title: 'Supplier Delivery Delay Alert',
          description: 'Apex Logistics delivery score dropped by 5% due to recent transit delays.',
          type: 'performance_drop',
          severity: 'low'
        }
      ]);
    }

    res.json({
      health: healthData,
      notifications,
      insights
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get spend forecasting details
// @route   GET /api/analytics/spend-forecast
// @access  Private
router.get('/analytics/spend-forecast', protect, async (req, res) => {
  try {
    const predictions = await getSpendPredictions();
    res.json({ predictions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Interact with AI chat assistant
// @route   POST /api/chat
// @access  Private
router.post('/chat', protect, async (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ message: 'Message text is required' });
  }
  try {
    const reply = await processAssistantMessage(message);
    res.json(reply);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get Audit Activity Logs
// @route   GET /api/logs
// @access  Private/Admin
router.get('/logs', protect, authorize('admin', 'procurement_officer'), async (req, res) => {
  try {
    const logs = await ActivityLog.find()
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
router.put('/notifications/:id/read', protect, async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    notification.read = true;
    await notification.save();
    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
