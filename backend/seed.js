import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Vendor from './models/Vendor.js';
import RFQ from './models/RFQ.js';
import Quotation from './models/Quotation.js';
import Approval from './models/Approval.js';
import PurchaseOrder from './models/PurchaseOrder.js';
import Invoice from './models/Invoice.js';
import Contract from './models/Contract.js';
import ActivityLog from './models/ActivityLog.js';
import Notification from './models/Notification.js';
import ProcurementInsight from './models/ProcurementInsight.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/vendorbridge';

// ─── Helper: Random date within a range ────────────────────────────────────────
const randomDate = (start, end) =>
  new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

// ─── MAIN SEED FUNCTION ────────────────────────────────────────────────────────
const seedDatabase = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log(`✅  Connected to MongoDB: ${MONGO_URI}`);

    // ── DROP ALL COLLECTIONS ──────────────────────────────────────────────────
    console.log('🗑️  Dropping existing data...');
    await Promise.all([
      User.deleteMany({}),
      Vendor.deleteMany({}),
      RFQ.deleteMany({}),
      Quotation.deleteMany({}),
      Approval.deleteMany({}),
      PurchaseOrder.deleteMany({}),
      Invoice.deleteMany({}),
      Contract.deleteMany({}),
      ActivityLog.deleteMany({}),
      Notification.deleteMany({}),
      ProcurementInsight.deleteMany({}),
    ]);
    console.log('✅  All collections cleared.');

    // ══════════════════════════════════════════════════════════════════════════
    // 1. VENDORS  (6 vendors across different categories)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('📦  Seeding Vendors...');
    const vendors = await Vendor.insertMany([
      {
        companyName: 'Global Tech Solutions',
        category: 'IT Equipment',
        gstNumber: 'GSTIN29AABBCC1234D',
        contactName: 'Rajesh Kumar',
        phone: '+919876543210',
        email: 'globaltech@vendorbridge.com',
        address: '102 Tech Park, Sector 5, Bengaluru, Karnataka',
        status: 'active',
        vendorScore: 92,
        deliveryScore: 95,
        costScore: 90,
        qualityScore: 92,
        riskScore: 10,
        riskFactors: { lateDeliveries: 0, rejectedQuotations: 1, overdueInvoices: 0, complaintCount: 0 },
      },
      {
        companyName: 'Furniture World Pvt Ltd',
        category: 'Furniture',
        gstNumber: 'GSTIN29DDEEFF5678F',
        contactName: 'Priya Sharma',
        phone: '+919988776655',
        email: 'furnitureworld@vendorbridge.com',
        address: 'A-45 Industrial Area, Okhla, New Delhi',
        status: 'active',
        vendorScore: 84,
        deliveryScore: 80,
        costScore: 88,
        qualityScore: 85,
        riskScore: 25,
        riskFactors: { lateDeliveries: 2, rejectedQuotations: 0, overdueInvoices: 1, complaintCount: 0 },
      },
      {
        companyName: 'Office Essentials India',
        category: 'Office Supplies',
        gstNumber: 'GSTIN27GGHHII9012G',
        contactName: 'Amit Patel',
        phone: '+919123456789',
        email: 'officeessentials@vendorbridge.com',
        address: 'B-12 Commerce Hub, Andheri East, Mumbai, Maharashtra',
        status: 'active',
        vendorScore: 78,
        deliveryScore: 75,
        costScore: 82,
        qualityScore: 80,
        riskScore: 30,
        riskFactors: { lateDeliveries: 3, rejectedQuotations: 2, overdueInvoices: 0, complaintCount: 1 },
      },
      {
        companyName: 'SecureNet Cybersolutions',
        category: 'Electronics',
        gstNumber: 'GSTIN33JJKKLL3456H',
        contactName: 'Vikram Singh',
        phone: '+918765432109',
        email: 'securenet@vendorbridge.com',
        address: '7th Floor, Cyber Towers, HITEC City, Hyderabad, Telangana',
        status: 'active',
        vendorScore: 96,
        deliveryScore: 98,
        costScore: 93,
        qualityScore: 96,
        riskScore: 5,
        riskFactors: { lateDeliveries: 0, rejectedQuotations: 0, overdueInvoices: 0, complaintCount: 0 },
      },
      {
        companyName: 'BuildRight Construction Supplies',
        category: 'Maintenance',
        gstNumber: 'GSTIN06MMNNOO7890I',
        contactName: 'Suresh Reddy',
        phone: '+917654321098',
        email: 'buildright@vendorbridge.com',
        address: 'Plot 34, Phase-2, Manesar Industrial Area, Gurugram, Haryana',
        status: 'suspended',
        vendorScore: 55,
        deliveryScore: 50,
        costScore: 65,
        qualityScore: 55,
        riskScore: 70,
        riskFactors: { lateDeliveries: 5, rejectedQuotations: 3, overdueInvoices: 2, complaintCount: 4 },
      },
      {
        companyName: 'MediSupply Healthcare',
        category: 'Office Supplies',
        gstNumber: 'GSTIN09PPQQRR1234J',
        contactName: 'Dr. Neha Gupta',
        phone: '+916543210987',
        email: 'medisupply@vendorbridge.com',
        address: '22 Medical Lane, Lucknow, Uttar Pradesh',
        status: 'pending',
        vendorScore: 100,
        deliveryScore: 100,
        costScore: 100,
        qualityScore: 100,
        riskScore: 0,
        riskFactors: { lateDeliveries: 0, rejectedQuotations: 0, overdueInvoices: 0, complaintCount: 0 },
      },
    ]);
    console.log(`   → ${vendors.length} vendors created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 2. USERS  (admin, officer, manager, + 2 vendor users)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('👤  Seeding Users...');
    const users = await User.create([
      { name: 'System Admin',        email: 'admin@vendorbridge.com',    password: 'password123', role: 'admin' },
      { name: 'Procurement Officer',  email: 'officer@vendorbridge.com',  password: 'password123', role: 'procurement_officer' },
      { name: 'Operations Manager',   email: 'manager@vendorbridge.com',  password: 'password123', role: 'manager' },
      { name: 'Rajesh Kumar',         email: 'vendor@vendorbridge.com',   password: 'password123', role: 'vendor', vendorId: vendors[0]._id },
      { name: 'Priya Sharma',         email: 'vendor2@vendorbridge.com',  password: 'password123', role: 'vendor', vendorId: vendors[1]._id },
    ]);
    console.log(`   → ${users.length} users created.`);

    const adminUser   = users[0];
    const officerUser = users[1];
    const managerUser = users[2];
    const vendorUser1 = users[3];
    const vendorUser2 = users[4];

    // ══════════════════════════════════════════════════════════════════════════
    // 3. RFQs  (6 RFQs in various statuses)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('📋  Seeding RFQs...');
    const rfqs = await RFQ.insertMany([
      {
        title: 'Annual IT Hardware Refresh – Laptops & Monitors',
        description: 'Procurement of 50 business laptops (i7, 16GB RAM, 512GB SSD) and 50 27-inch IPS monitors for the engineering team. Must include 3-year warranty and next-business-day on-site support.',
        category: 'IT Equipment',
        items: [
          { itemDescription: 'Dell Latitude 5540 Laptop', quantity: 50, unit: 'units' },
          { itemDescription: '27-inch IPS Monitor (Dell P2723QE)', quantity: 50, unit: 'units' },
        ],
        deadline: daysFromNow(30),
        assignedVendors: [vendors[0]._id, vendors[3]._id],
        status: 'published',
        createdBy: officerUser._id,
      },
      {
        title: 'Office Furniture – Standing Desks & Ergonomic Chairs',
        description: 'Supply 100 height-adjustable standing desks and 100 ergonomic office chairs for the new Bengaluru campus. Installation included.',
        category: 'Furniture',
        items: [
          { itemDescription: 'Height-Adjustable Standing Desk', quantity: 100, unit: 'units' },
          { itemDescription: 'Ergonomic Office Chair (Herman Miller Aeron)', quantity: 100, unit: 'units' },
        ],
        deadline: daysFromNow(20),
        assignedVendors: [vendors[1]._id],
        status: 'published',
        createdBy: officerUser._id,
      },
      {
        title: 'Quarterly Stationery & Office Supplies – Q3 2026',
        description: 'Bulk procurement of A4 copier paper, printer toner cartridges, binders, sticky notes, and whiteboard markers for all offices.',
        category: 'Office Supplies',
        items: [
          { itemDescription: 'A4 Copier Paper (500 sheets/ream)', quantity: 2000, unit: 'reams' },
          { itemDescription: 'HP LaserJet Toner Cartridge (Black)', quantity: 100, unit: 'pcs' },
          { itemDescription: 'Whiteboard Markers (Assorted)', quantity: 500, unit: 'pcs' },
        ],
        deadline: daysFromNow(14),
        assignedVendors: [vendors[2]._id, vendors[5]._id],
        status: 'published',
        createdBy: officerUser._id,
      },
      {
        title: 'Network Security Upgrade – Firewalls & Switches',
        description: 'Upgrade existing network infrastructure with enterprise-grade firewalls and 48-port PoE managed switches across 5 office locations.',
        category: 'Electronics',
        items: [
          { itemDescription: 'Palo Alto PA-460 Firewall', quantity: 5, unit: 'units' },
          { itemDescription: 'Cisco Catalyst 9200L 48-Port PoE+ Switch', quantity: 15, unit: 'units' },
        ],
        deadline: daysFromNow(45),
        assignedVendors: [vendors[3]._id],
        status: 'draft',
        createdBy: officerUser._id,
      },
      {
        title: 'HVAC Maintenance Contract – Annual',
        description: 'Annual maintenance contract for HVAC systems across 3 office buildings. Includes quarterly servicing and emergency callouts.',
        category: 'Maintenance',
        items: [
          { itemDescription: 'HVAC Quarterly Service (3 buildings)', quantity: 4, unit: 'visits' },
          { itemDescription: 'Emergency Callout Response', quantity: 12, unit: 'calls' },
        ],
        deadline: daysAgo(5),
        assignedVendors: [vendors[4]._id],
        status: 'closed',
        createdBy: adminUser._id,
      },
      {
        title: 'Server Room UPS & Battery Backup Replacement',
        description: 'Replace aging UPS systems in the primary and DR data centres. Must include installation, testing, and old unit disposal.',
        category: 'IT Equipment',
        items: [
          { itemDescription: 'APC Smart-UPS 3000VA Rack-mount', quantity: 10, unit: 'units' },
          { itemDescription: 'UPS Battery Module (replacement)', quantity: 20, unit: 'units' },
        ],
        deadline: daysFromNow(60),
        assignedVendors: [vendors[0]._id, vendors[3]._id],
        status: 'published',
        createdBy: officerUser._id,
      },
    ]);
    console.log(`   → ${rfqs.length} RFQs created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 4. QUOTATIONS  (8 quotations across different RFQs & vendors)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('💰  Seeding Quotations...');
    const quotations = await Quotation.insertMany([
      // RFQ 1: IT Hardware – two competing bids
      {
        rfqId: rfqs[0]._id,
        vendorId: vendors[0]._id,
        pricing: [
          { itemDescription: 'Dell Latitude 5540 Laptop', pricePerUnit: 72000, total: 3600000 },
          { itemDescription: '27-inch IPS Monitor (Dell P2723QE)', pricePerUnit: 28000, total: 1400000 },
        ],
        deliveryTimeline: 14,
        notes: 'Includes 3-year on-site warranty. Volume discount applied.',
        status: 'approved',
        version: 1,
      },
      {
        rfqId: rfqs[0]._id,
        vendorId: vendors[3]._id,
        pricing: [
          { itemDescription: 'Dell Latitude 5540 Laptop', pricePerUnit: 74500, total: 3725000 },
          { itemDescription: '27-inch IPS Monitor (Dell P2723QE)', pricePerUnit: 27500, total: 1375000 },
        ],
        deliveryTimeline: 10,
        notes: 'Express delivery available. Extended 5-year warranty option at additional ₹2,000/unit.',
        status: 'under_review',
        version: 1,
      },
      // RFQ 2: Furniture – one bid
      {
        rfqId: rfqs[1]._id,
        vendorId: vendors[1]._id,
        pricing: [
          { itemDescription: 'Height-Adjustable Standing Desk', pricePerUnit: 18500, total: 1850000 },
          { itemDescription: 'Ergonomic Office Chair (Herman Miller Aeron)', pricePerUnit: 45000, total: 4500000 },
        ],
        deliveryTimeline: 21,
        notes: 'Installation included. Delivery in 2 batches.',
        status: 'submitted',
        version: 1,
      },
      // RFQ 3: Office Supplies – two bids
      {
        rfqId: rfqs[2]._id,
        vendorId: vendors[2]._id,
        pricing: [
          { itemDescription: 'A4 Copier Paper (500 sheets/ream)', pricePerUnit: 210, total: 420000 },
          { itemDescription: 'HP LaserJet Toner Cartridge (Black)', pricePerUnit: 3200, total: 320000 },
          { itemDescription: 'Whiteboard Markers (Assorted)', pricePerUnit: 45, total: 22500 },
        ],
        deliveryTimeline: 7,
        notes: 'Free delivery for orders above ₹1,00,000.',
        status: 'submitted',
        version: 1,
      },
      {
        rfqId: rfqs[2]._id,
        vendorId: vendors[5]._id,
        pricing: [
          { itemDescription: 'A4 Copier Paper (500 sheets/ream)', pricePerUnit: 195, total: 390000 },
          { itemDescription: 'HP LaserJet Toner Cartridge (Black)', pricePerUnit: 3400, total: 340000 },
          { itemDescription: 'Whiteboard Markers (Assorted)', pricePerUnit: 40, total: 20000 },
        ],
        deliveryTimeline: 10,
        notes: 'First order – introductory pricing.',
        status: 'submitted',
        version: 1,
      },
      // RFQ 5: HVAC (closed) – one approved bid
      {
        rfqId: rfqs[4]._id,
        vendorId: vendors[4]._id,
        pricing: [
          { itemDescription: 'HVAC Quarterly Service (3 buildings)', pricePerUnit: 85000, total: 340000 },
          { itemDescription: 'Emergency Callout Response', pricePerUnit: 15000, total: 180000 },
        ],
        deliveryTimeline: 3,
        notes: 'Includes replacement of worn filters per visit.',
        status: 'approved',
        version: 1,
      },
      // RFQ 6: UPS – two bids
      {
        rfqId: rfqs[5]._id,
        vendorId: vendors[0]._id,
        pricing: [
          { itemDescription: 'APC Smart-UPS 3000VA Rack-mount', pricePerUnit: 125000, total: 1250000 },
          { itemDescription: 'UPS Battery Module (replacement)', pricePerUnit: 18000, total: 360000 },
        ],
        deliveryTimeline: 18,
        notes: 'Includes installation and 1-year AMC.',
        status: 'submitted',
        version: 1,
      },
      {
        rfqId: rfqs[5]._id,
        vendorId: vendors[3]._id,
        pricing: [
          { itemDescription: 'APC Smart-UPS 3000VA Rack-mount', pricePerUnit: 130000, total: 1300000 },
          { itemDescription: 'UPS Battery Module (replacement)', pricePerUnit: 17000, total: 340000 },
        ],
        deliveryTimeline: 12,
        notes: 'Old UPS disposal included at no additional cost.',
        status: 'submitted',
        version: 1,
      },
    ]);
    console.log(`   → ${quotations.length} quotations created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 5. APPROVALS  (for the approved quotations)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('✅  Seeding Approvals...');
    const approvals = await Approval.insertMany([
      {
        rfqId: rfqs[0]._id,
        quotationId: quotations[0]._id,
        currentLevel: 3,
        maxLevels: 3,
        status: 'approved',
        history: [
          { approvedBy: managerUser._id, approvedAt: daysAgo(10), level: 1, comments: 'Price competitive. Approved.', action: 'approved' },
          { approvedBy: adminUser._id,   approvedAt: daysAgo(8),  level: 2, comments: 'Budget confirmed. Proceed.', action: 'approved' },
          { approvedBy: adminUser._id,   approvedAt: daysAgo(7),  level: 3, comments: 'Final approval granted.', action: 'approved' },
        ],
      },
      {
        rfqId: rfqs[4]._id,
        quotationId: quotations[5]._id,
        currentLevel: 3,
        maxLevels: 3,
        status: 'approved',
        history: [
          { approvedBy: managerUser._id, approvedAt: daysAgo(20), level: 1, comments: 'Maintenance contract looks good.', action: 'approved' },
          { approvedBy: adminUser._id,   approvedAt: daysAgo(18), level: 2, comments: 'Within budget allocation.', action: 'approved' },
          { approvedBy: adminUser._id,   approvedAt: daysAgo(17), level: 3, comments: 'Approved. Issue PO.', action: 'approved' },
        ],
      },
      {
        rfqId: rfqs[1]._id,
        quotationId: quotations[2]._id,
        currentLevel: 1,
        maxLevels: 3,
        status: 'pending',
        history: [],
      },
    ]);
    console.log(`   → ${approvals.length} approvals created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 6. PURCHASE ORDERS  (for approved quotations)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('📄  Seeding Purchase Orders...');
    const purchaseOrders = await PurchaseOrder.insertMany([
      {
        poNumber: 'PO-2026-001',
        rfqId: rfqs[0]._id,
        quotationId: quotations[0]._id,
        vendorId: vendors[0]._id,
        items: [
          { itemDescription: 'Dell Latitude 5540 Laptop', quantity: 50, pricePerUnit: 72000, total: 3600000 },
          { itemDescription: '27-inch IPS Monitor (Dell P2723QE)', quantity: 50, pricePerUnit: 28000, total: 1400000 },
        ],
        subtotal: 5000000,
        taxAmount: 900000,
        totalAmount: 5900000,
        status: 'accepted',
        approvedBy: adminUser._id,
      },
      {
        poNumber: 'PO-2026-002',
        rfqId: rfqs[4]._id,
        quotationId: quotations[5]._id,
        vendorId: vendors[4]._id,
        items: [
          { itemDescription: 'HVAC Quarterly Service (3 buildings)', quantity: 4, pricePerUnit: 85000, total: 340000 },
          { itemDescription: 'Emergency Callout Response', quantity: 12, pricePerUnit: 15000, total: 180000 },
        ],
        subtotal: 520000,
        taxAmount: 93600,
        totalAmount: 613600,
        status: 'delivered',
        approvedBy: adminUser._id,
      },
      {
        poNumber: 'PO-2026-003',
        rfqId: rfqs[0]._id,
        quotationId: quotations[0]._id,
        vendorId: vendors[0]._id,
        items: [
          { itemDescription: 'Dell Latitude 5540 Laptop', quantity: 10, pricePerUnit: 72000, total: 720000 },
        ],
        subtotal: 720000,
        taxAmount: 129600,
        totalAmount: 849600,
        status: 'sent_to_vendor',
        approvedBy: managerUser._id,
      },
    ]);
    console.log(`   → ${purchaseOrders.length} purchase orders created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 7. INVOICES  (linked to POs)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('🧾  Seeding Invoices...');
    const invoices = await Invoice.insertMany([
      {
        invoiceNumber: 'INV-2026-001',
        purchaseOrderId: purchaseOrders[0]._id,
        vendorId: vendors[0]._id,
        amountDue: 5000000,
        taxAmount: 900000,
        totalAmount: 5900000,
        status: 'pending_payment',
        dueDate: daysFromNow(15),
      },
      {
        invoiceNumber: 'INV-2026-002',
        purchaseOrderId: purchaseOrders[1]._id,
        vendorId: vendors[4]._id,
        amountDue: 520000,
        taxAmount: 93600,
        totalAmount: 613600,
        status: 'paid',
        dueDate: daysAgo(5),
      },
      {
        invoiceNumber: 'INV-2026-003',
        purchaseOrderId: purchaseOrders[0]._id,
        vendorId: vendors[0]._id,
        amountDue: 2500000,
        taxAmount: 450000,
        totalAmount: 2950000,
        status: 'overdue',
        dueDate: daysAgo(10),
      },
    ]);
    console.log(`   → ${invoices.length} invoices created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 8. CONTRACTS  (vendor contracts with various statuses)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('📝  Seeding Contracts...');
    const contracts = await Contract.insertMany([
      {
        contractNumber: 'CON-2026-001',
        vendorId: vendors[0]._id,
        startDate: daysAgo(180),
        endDate: daysFromNow(185),
        value: 15000000,
        status: 'active',
      },
      {
        contractNumber: 'CON-2026-002',
        vendorId: vendors[1]._id,
        startDate: daysAgo(365),
        endDate: daysFromNow(25),
        value: 8500000,
        status: 'pending_renewal',
      },
      {
        contractNumber: 'CON-2026-003',
        vendorId: vendors[3]._id,
        startDate: daysAgo(90),
        endDate: daysFromNow(275),
        value: 22000000,
        status: 'active',
      },
      {
        contractNumber: 'CON-2025-004',
        vendorId: vendors[4]._id,
        startDate: daysAgo(400),
        endDate: daysAgo(35),
        value: 3200000,
        status: 'expired',
      },
      {
        contractNumber: 'CON-2026-005',
        vendorId: vendors[2]._id,
        startDate: daysAgo(60),
        endDate: daysFromNow(305),
        value: 4500000,
        status: 'active',
      },
    ]);
    console.log(`   → ${contracts.length} contracts created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 9. ACTIVITY LOGS  (recent activity for the dashboard)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('📊  Seeding Activity Logs...');
    const activityLogs = await ActivityLog.insertMany([
      { userId: adminUser._id,   action: 'USER_LOGIN',      details: 'System Admin logged in from 192.168.1.100' },
      { userId: officerUser._id, action: 'RFQ_CREATED',     details: 'Created RFQ: Annual IT Hardware Refresh – Laptops & Monitors' },
      { userId: officerUser._id, action: 'RFQ_CREATED',     details: 'Created RFQ: Office Furniture – Standing Desks & Ergonomic Chairs' },
      { userId: vendorUser1._id, action: 'BID_SUBMITTED',   details: 'Global Tech Solutions submitted quotation for IT Hardware RFQ' },
      { userId: vendorUser2._id, action: 'BID_SUBMITTED',   details: 'Furniture World Pvt Ltd submitted quotation for Furniture RFQ' },
      { userId: managerUser._id, action: 'APPROVAL_ACTION', details: 'Approved quotation from Global Tech Solutions (Level 1)' },
      { userId: adminUser._id,   action: 'APPROVAL_ACTION', details: 'Final approval granted for IT Hardware PO-2026-001' },
      { userId: adminUser._id,   action: 'PO_CREATED',      details: 'Purchase Order PO-2026-001 issued to Global Tech Solutions (₹59,00,000)' },
      { userId: officerUser._id, action: 'INVOICE_RECEIVED',details: 'Invoice INV-2026-001 received from Global Tech Solutions' },
      { userId: adminUser._id,   action: 'INVOICE_PAID',    details: 'Invoice INV-2026-002 marked as paid (₹6,13,600)' },
      { userId: officerUser._id, action: 'RFQ_CREATED',     details: 'Created RFQ: Quarterly Stationery & Office Supplies – Q3 2026' },
      { userId: officerUser._id, action: 'RFQ_CREATED',     details: 'Created RFQ: Server Room UPS & Battery Backup Replacement' },
      { userId: managerUser._id, action: 'USER_LOGIN',      details: 'Operations Manager logged in from 10.0.0.52' },
      { userId: officerUser._id, action: 'VENDOR_ADDED',    details: 'New vendor onboarded: MediSupply Healthcare (Pending approval)' },
      { userId: adminUser._id,   action: 'CONTRACT_ALERT',  details: 'Contract CON-2026-002 with Furniture World expires in 25 days' },
    ]);
    console.log(`   → ${activityLogs.length} activity logs created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 10. NOTIFICATIONS  (for various users)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('🔔  Seeding Notifications...');
    const notifications = await Notification.insertMany([
      { userId: officerUser._id, message: 'New quotation received from Global Tech Solutions for IT Hardware RFQ', type: 'quotation', read: false },
      { userId: officerUser._id, message: 'New quotation received from SecureNet Cybersolutions for IT Hardware RFQ', type: 'quotation', read: false },
      { userId: managerUser._id, message: 'Approval pending: Furniture quotation from Furniture World Pvt Ltd (₹63,50,000)', type: 'approval', read: false },
      { userId: adminUser._id,   message: 'Invoice INV-2026-003 is overdue by 10 days. Vendor: Global Tech Solutions', type: 'invoice', read: false },
      { userId: adminUser._id,   message: 'Contract CON-2026-002 with Furniture World expires in 25 days', type: 'contract', read: false },
      { userId: vendorUser1._id, message: 'Your quotation for IT Hardware RFQ has been approved!', type: 'quotation', read: true },
      { userId: vendorUser1._id, message: 'New RFQ assigned: Server Room UPS & Battery Backup Replacement', type: 'rfq', read: false },
      { userId: vendorUser2._id, message: 'New RFQ assigned: Office Furniture – Standing Desks & Ergonomic Chairs', type: 'rfq', read: true },
      { userId: officerUser._id, message: 'RFQ "HVAC Maintenance Contract – Annual" has been closed', type: 'rfq', read: true },
      { userId: adminUser._id,   message: 'BuildRight Construction Supplies flagged as high-risk vendor (Risk Score: 70)', type: 'contract', read: false },
    ]);
    console.log(`   → ${notifications.length} notifications created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // 11. PROCUREMENT INSIGHTS  (AI-generated insights for the dashboard)
    // ══════════════════════════════════════════════════════════════════════════
    console.log('🤖  Seeding Procurement Insights...');
    const insights = await ProcurementInsight.insertMany([
      {
        title: 'IT Equipment Price Inflation Alert',
        description: 'Laptop prices from top-3 vendors have increased 12% quarter-over-quarter. Consider locking in contracts before Q4 to avoid further price hikes.',
        type: 'price_inflation',
        severity: 'high',
      },
      {
        title: 'Vendor Delivery Risk – BuildRight Construction',
        description: 'BuildRight Construction Supplies has a 70% risk score with 5 late deliveries and 4 complaints in the past 6 months. Recommend suspending further orders pending vendor review.',
        type: 'delay_risk',
        severity: 'high',
      },
      {
        title: 'Contract Expiry – Furniture World Pvt Ltd',
        description: 'Contract CON-2026-002 with Furniture World Pvt Ltd expires in 25 days (value: ₹85,00,000). Initiate renewal negotiations to ensure uninterrupted supply.',
        type: 'contract_expiry',
        severity: 'medium',
      },
      {
        title: 'Cost Optimization Opportunity – Office Supplies',
        description: 'Consolidating stationery orders from 3 vendors to 1 preferred vendor could yield 15–18% savings (est. ₹2,40,000/year). MediSupply Healthcare offers competitive introductory pricing.',
        type: 'general',
        severity: 'low',
      },
      {
        title: 'Vendor Performance Drop – Office Essentials India',
        description: 'Office Essentials India\'s delivery score dropped from 88 to 75 over the last quarter. 3 late deliveries recorded. Schedule vendor performance review meeting.',
        type: 'performance_drop',
        severity: 'medium',
      },
      {
        title: 'Spend Forecast – Q3 2026',
        description: 'Projected Q3 spend: ₹1.2 Cr across IT Equipment (45%), Furniture (25%), Office Supplies (15%), and Maintenance (15%). IT spend trending 20% above budget.',
        type: 'general',
        severity: 'medium',
      },
    ]);
    console.log(`   → ${insights.length} procurement insights created.`);

    // ══════════════════════════════════════════════════════════════════════════
    // SUMMARY
    // ══════════════════════════════════════════════════════════════════════════
    console.log('\n══════════════════════════════════════════════════════════');
    console.log('🎉  DATABASE SEEDED SUCCESSFULLY!');
    console.log('══════════════════════════════════════════════════════════');
    console.log(`   Vendors:              ${vendors.length}`);
    console.log(`   Users:                ${users.length}`);
    console.log(`   RFQs:                 ${rfqs.length}`);
    console.log(`   Quotations:           ${quotations.length}`);
    console.log(`   Approvals:            ${approvals.length}`);
    console.log(`   Purchase Orders:      ${purchaseOrders.length}`);
    console.log(`   Invoices:             ${invoices.length}`);
    console.log(`   Contracts:            ${contracts.length}`);
    console.log(`   Activity Logs:        ${activityLogs.length}`);
    console.log(`   Notifications:        ${notifications.length}`);
    console.log(`   Procurement Insights: ${insights.length}`);
    console.log('══════════════════════════════════════════════════════════');
    console.log('\n🔑  LOGIN CREDENTIALS (all passwords: password123):');
    console.log('   Admin:      admin@vendorbridge.com');
    console.log('   Officer:    officer@vendorbridge.com');
    console.log('   Manager:    manager@vendorbridge.com');
    console.log('   Vendor 1:   vendor@vendorbridge.com');
    console.log('   Vendor 2:   vendor2@vendorbridge.com');
    console.log('══════════════════════════════════════════════════════════\n');

    await mongoose.connection.close();
    console.log('🔌  MongoDB connection closed.');
    process.exit(0);

  } catch (error) {
    console.error('❌  Seed failed:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedDatabase();
