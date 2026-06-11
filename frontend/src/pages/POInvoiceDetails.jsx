import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  FileText,
  Receipt,
  Download,
  Mail,
  Send,
  Plus,
  CheckCircle,
  Eye,
  FileCheck2,
  Sparkles
} from 'lucide-react';
import axios from 'axios';
import OCRInvoiceReader from '../components/OCRInvoiceReader';

const POInvoiceDetails = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('PO'); // 'PO' or 'Invoice'
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeDetail, setActiveDetail] = useState(null); // Selected PO or Invoice object
  const [emailStatus, setEmailStatus] = useState('');

  // OCR modal trigger
  const [showOCRModal, setShowOCRModal] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const poRes = await axios.get('http://localhost:5000/api/purchase-orders');
      setPurchaseOrders(poRes.data);

      const invRes = await axios.get('http://localhost:5000/api/invoices');
      setInvoices(invRes.data);
    } catch (error) {
      console.error('Error fetching POs/Invoices:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleGenerateInvoice = async (poId) => {
    try {
      await axios.post('http://localhost:5000/api/invoices', { purchaseOrderId: poId });
      setActiveTab('Invoice');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Invoice generation failed');
    }
  };

  const handleDownloadPDF = (type, id, number) => {
    const endpoint = type === 'PO' ? 'purchase-orders' : 'invoices';
    // Open in new window or force trigger standard download
    window.open(`http://localhost:5000/api/${endpoint}/${id}/download`, '_blank');
  };

  const handleSendEmail = async (id) => {
    setEmailStatus('sending');
    try {
      const res = await axios.post(`http://localhost:5000/api/invoices/${id}/send-email`);
      setEmailStatus('success');
      setTimeout(() => setEmailStatus(''), 4000);
    } catch (error) {
      console.error(error);
      setEmailStatus('failed');
    }
  };

  const handleOCRComplete = () => {
    setShowOCRModal(false);
    setActiveTab('Invoice');
    fetchData();
  };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">Financial Documents</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Access purchase orders, generated invoices, and manage email dispatches.
          </p>
        </div>
        
        {/* OCR Trigger */}
        {user.role === 'procurement_officer' && (
          <button
            onClick={() => setShowOCRModal(true)}
            className="btn-primary flex items-center gap-2 text-xs py-2.5"
          >
            <Sparkles size={16} />
            <span>Process OCR Invoice</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-slate-200/50 dark:border-slate-800/40 pb-px">
        <button
          onClick={() => {
            setActiveTab('PO');
            setActiveDetail(null);
          }}
          className={`px-5 py-2.5 font-display text-sm font-semibold transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'PO'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <FileText size={16} />
          <span>Purchase Orders</span>
        </button>
        <button
          onClick={() => {
            setActiveTab('Invoice');
            setActiveDetail(null);
          }}
          className={`px-5 py-2.5 font-display text-sm font-semibold transition-all flex items-center gap-2 border-b-2 ${
            activeTab === 'Invoice'
              ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
          }`}
        >
          <Receipt size={16} />
          <span>Invoices</span>
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">Loading documents...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Table List (Left Col) */}
          <div className="lg:col-span-2 glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                    <th className="p-4">Doc Number</th>
                    <th className="p-4">Supplier</th>
                    <th className="p-4 text-right">Value Total</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {activeTab === 'PO' ? (
                    purchaseOrders.length === 0 ? (
                      <tr><td colSpan="4" className="text-center py-8 text-slate-400">No POs generated.</td></tr>
                    ) : (
                      purchaseOrders.map((po) => (
                        <tr key={po._id} className="border-b border-slate-200/30 dark:border-slate-800/20 table-row-hover">
                          <td className="p-4 font-semibold text-slate-800 dark:text-slate-100">{po.poNumber}</td>
                          <td className="p-4">{po.vendorId?.companyName || 'Unknown Vendor'}</td>
                          <td className="p-4 text-right font-bold">₹{po.totalAmount.toLocaleString()}</td>
                          <td className="p-4 text-right flex justify-end gap-2">
                            <button
                              onClick={() => setActiveDetail(po)}
                              className="text-indigo-600 hover:underline font-bold"
                            >
                              Details
                            </button>
                            {user.role === 'vendor' && po.status === 'sent_to_vendor' && (
                              <button
                                onClick={() => handleGenerateInvoice(po._id)}
                                className="text-emerald-500 hover:underline font-bold flex items-center gap-1"
                              >
                                <Plus size={12} /> Invoice
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )
                  ) : (
                    invoices.length === 0 ? (
                      <tr><td colSpan="4" className="text-center py-8 text-slate-400">No invoices raised.</td></tr>
                    ) : (
                      invoices.map((inv) => (
                        <tr key={inv._id} className="border-b border-slate-200/30 dark:border-slate-800/20 table-row-hover">
                          <td className="p-4 font-semibold text-slate-800 dark:text-slate-100">{inv.invoiceNumber}</td>
                          <td className="p-4">{inv.vendorId?.companyName || 'Unknown Vendor'}</td>
                          <td className="p-4 text-right font-bold">₹{inv.totalAmount.toLocaleString()}</td>
                          <td className="p-4 text-right flex justify-end gap-2">
                            <button
                              onClick={() => setActiveDetail(inv)}
                              className="text-indigo-600 hover:underline font-bold"
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      ))
                    )
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Details & Action Drawer (Right Col) */}
          <div className="lg:col-span-1">
            {activeDetail ? (
              <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-800/40 space-y-5">
                <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 pb-2 border-b border-slate-200/50 dark:border-slate-800/20">
                  Document Preview
                </h3>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Document ID</span>
                    <p className="font-bold text-slate-800 dark:text-slate-100 text-sm mt-0.5">
                      {activeTab === 'PO' ? activeDetail.poNumber : activeDetail.invoiceNumber}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Supplier</span>
                    <p className="font-semibold">{activeDetail.vendorId?.companyName || 'Unknown Vendor'}</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/20 space-y-2">
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Subtotal:</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        ₹{(activeTab === 'PO' ? activeDetail.subtotal : activeDetail.amountDue).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Tax (18% GST):</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        ₹{activeDetail.taxAmount.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                      <span>Grand Total:</span>
                      <span>₹{activeDetail.totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-200/50 dark:border-slate-800/20">
                  <button
                    onClick={() => handleDownloadPDF(activeTab, activeDetail._id, activeTab === 'PO' ? activeDetail.poNumber : activeDetail.invoiceNumber)}
                    className="w-full btn-primary text-xs py-2 flex items-center justify-center gap-2"
                  >
                    <Download size={14} />
                    <span>Download PDF File</span>
                  </button>

                  {activeTab === 'Invoice' && (
                    <button
                      onClick={() => handleSendEmail(activeDetail._id)}
                      disabled={emailStatus === 'sending'}
                      className="w-full btn-secondary text-xs py-2 flex items-center justify-center gap-2"
                    >
                      <Mail size={14} />
                      <span>
                        {emailStatus === 'sending' 
                          ? 'Sending PDF...' 
                          : emailStatus === 'success' 
                          ? 'Sent Successfully!' 
                          : 'Send PDF via Email'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                Select a document from the list to preview details and access print actions.
              </div>
            )}
          </div>
        </div>
      )}

      {/* OCR Modal */}
      {showOCRModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200/50 dark:border-slate-800/50">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold font-display flex items-center gap-2">
                <Sparkles className="text-indigo-600" size={20} />
                <span>Process OCR Invoice</span>
              </h2>
            </div>
            <OCRInvoiceReader onComplete={handleOCRComplete} onClose={() => setShowOCRModal(false)} />
          </div>
        </div>
      )}
    </div>
  );
};

export default POInvoiceDetails;
