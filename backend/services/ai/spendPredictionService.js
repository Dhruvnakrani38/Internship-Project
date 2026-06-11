import axios from 'axios';
import PurchaseOrder from '../../models/PurchaseOrder.js';

// Fallback Javascript category forecast using simple linear regression
const calculateJSPredictions = (historicalData) => {
  const categories = ['Office Supplies', 'Electronics', 'IT Equipment', 'Furniture'];
  const results = {};

  categories.forEach(cat => {
    // Get historical points for this category (mocked if sparse, or calculated from inputs)
    const points = historicalData[cat] || [120000, 140000, 135000, 160000, 155000, 170000];
    
    // Fit a simple line: y = mx + c
    const n = points.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += points[i];
      sumXY += i * points[i];
      sumXX += i * i;
    }
    const m = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const c = (sumY - m * sumX) / n;

    // Forecast next month (index = n)
    const forecast = Math.round(m * n + c);

    results[cat] = {
      historical: points,
      forecast: Math.max(10000, forecast) // prevent negative values
    };
  });

  return results;
};

export const getSpendPredictions = async () => {
  // Aggregate actual PO details by category and month (mock data + actual DB totals)
  try {
    const pos = await PurchaseOrder.find({ status: { $in: ['accepted', 'delivered'] } }).populate('rfqId');
    
    // Initialize standard category historical logs (last 6 months base defaults + DB data)
    const categoryHistory = {
      'Office Supplies': [45000, 48000, 52000, 49000, 53000, 55000],
      'Electronics': [120000, 115000, 130000, 125000, 140000, 138000],
      'IT Equipment': [320000, 340000, 310000, 360000, 390000, 410000],
      'Furniture': [80000, 95000, 85000, 90000, 110000, 105000]
    };

    // Add actual DB orders to current month (index 5)
    pos.forEach(po => {
      const category = po.rfqId?.category;
      if (category && categoryHistory[category]) {
        categoryHistory[category][5] += po.totalAmount;
      }
    });

    const fastapiUrl = process.env.FASTAPI_URL || 'http://localhost:8000';

    try {
      const response = await axios.post(`${fastapiUrl}/api/ai/predict-spend`, {
        history: categoryHistory
      }, { timeout: 3000 }); // 3 seconds timeout

      if (response.data && response.data.predictions) {
        return response.data.predictions;
      }
    } catch (apiError) {
      console.log('FastAPI spend prediction offline, using Javascript fallback calculation.');
    }

    return calculateJSPredictions(categoryHistory);
  } catch (error) {
    console.error('Error in spend prediction service:', error);
    throw error;
  }
};
