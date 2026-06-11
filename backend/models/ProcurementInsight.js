import mongoose from 'mongoose';

const procurementInsightSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['price_inflation', 'delay_risk', 'contract_expiry', 'performance_drop', 'general'],
      default: 'general',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    }
  },
  {
    timestamps: true,
  }
);

const ProcurementInsight = mongoose.model('ProcurementInsight', procurementInsightSchema);

export default ProcurementInsight;
