import mongoose from 'mongoose';

const approvalSchema = new mongoose.Schema(
  {
    rfqId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RFQ',
      required: true,
    },
    quotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      required: true,
    },
    currentLevel: {
      type: Number,
      default: 1, // 1: Manager, 2: Finance, 3: Admin
    },
    maxLevels: {
      type: Number,
      default: 3,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'changes_requested'],
      default: 'pending',
    },
    history: [
      {
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        approvedAt: { type: Date, default: Date.now },
        level: { type: Number },
        comments: { type: String },
        action: {
          type: String,
          enum: ['approved', 'rejected', 'changes_requested'],
          required: true
        }
      }
    ]
  },
  {
    timestamps: true,
  }
);

const Approval = mongoose.model('Approval', approvalSchema);

export default Approval;
