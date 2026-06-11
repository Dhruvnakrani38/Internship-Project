import mongoose from 'mongoose';

const quotationSchema = new mongoose.Schema(
  {
    rfqId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RFQ',
      required: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
    },
    pricing: [
      {
        itemDescription: { type: String, required: true },
        pricePerUnit: { type: Number, required: true },
        total: { type: Number, required: true }
      }
    ],
    deliveryTimeline: {
      type: Number, // Estimated delivery in days
      required: true,
    },
    notes: {
      type: String,
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'approved', 'rejected'],
      default: 'submitted',
    },
    version: {
      type: Number,
      default: 1,
    }
  },
  {
    timestamps: true,
  }
);

const Quotation = mongoose.model('Quotation', quotationSchema);

export default Quotation;
