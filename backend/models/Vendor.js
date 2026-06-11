import mongoose from 'mongoose';

const vendorSchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
    },
    category: {
      type: String, // e.g., 'Office Supplies', 'Electronics', 'IT Equipment', 'Furniture'
      required: true,
    },
    gstNumber: {
      type: String,
      required: true,
      unique: true,
    },
    contactName: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    address: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'active', 'suspended'],
      default: 'pending',
    },
    vendorScore: {
      type: Number,
      default: 100, // Composite Score out of 100
    },
    deliveryScore: {
      type: Number,
      default: 100, // 40% Weight
    },
    costScore: {
      type: Number,
      default: 100, // 30% Weight
    },
    qualityScore: {
      type: Number,
      default: 100, // 20% Weight
    },
    riskScore: {
      type: Number,
      default: 0, // 10% Weight (low is good, high risk is bad)
    },
    riskFactors: {
      lateDeliveries: { type: Number, default: 0 },
      rejectedQuotations: { type: Number, default: 0 },
      overdueInvoices: { type: Number, default: 0 },
      complaintCount: { type: Number, default: 0 }
    }
  },
  {
    timestamps: true,
  }
);

const Vendor = mongoose.model('Vendor', vendorSchema);

export default Vendor;
