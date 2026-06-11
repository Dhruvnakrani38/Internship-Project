import mongoose from 'mongoose';

const rfqSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String, // 'Office Supplies', 'Electronics', 'IT Equipment', 'Furniture'
      required: true,
    },
    items: [
      {
        itemDescription: { type: String, required: true },
        quantity: { type: Number, required: true },
        unit: { type: String, default: 'units' }, // e.g., 'units', 'pcs', 'hrs'
      }
    ],
    deadline: {
      type: Date,
      required: true,
    },
    attachments: [
      {
        fileName: { type: String },
        filePath: { type: String }
      }
    ],
    assignedVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor'
      }
    ],
    status: {
      type: String,
      enum: ['draft', 'published', 'closed'],
      default: 'draft',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    }
  },
  {
    timestamps: true,
  }
);

const RFQ = mongoose.model('RFQ', rfqSchema);

export default RFQ;
