import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Search, Plus, Filter, ShieldAlert, Star, AlertTriangle, ShieldCheck, RefreshCw } from 'lucide-react';
import axios from 'axios';

const VendorManagement = () => {
  const { user } = useAuth();
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  // Form States
  const [companyName, setCompanyName] = useState('');
  const [vendorCategory, setVendorCategory] = useState('IT Equipment');
  const [gstNumber, setGstNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost:5000/api/vendors', {
        params: { search, category }
      });
      setVendors(res.data);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVendors();
  }, [search, category]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await axios.post('http://localhost:5000/api/vendors', {
        companyName,
        category: vendorCategory,
        gstNumber,
        contactName,
        phone,
        email,
        address
      });
      
      // Clear and close
      setCompanyName('');
      setGstNumber('');
      setContactName('');
      setPhone('');
      setEmail('');
      setAddress('');
      setShowModal(false);
      fetchVendors();
    } catch (error) {
      setFormError(error.response?.data?.message || 'Failed to create vendor');
    }
  };

  const toggleStatus = async (id, currentStatus) => {
    if (user.role !== 'admin') return; // only admins toggle status
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await axios.put(`http://localhost:5000/api/vendors/${id}/status`, { status: newStatus });
      fetchVendors();
    } catch (error) {
      console.error('Error updating vendor status:', error);
    }
  };

  const getRiskColor = (score) => {
    if (score >= 60) return 'text-rose-500 bg-rose-500/10';
    if (score >= 30) return 'text-amber-500 bg-amber-500/10';
    return 'text-emerald-500 bg-emerald-500/10';
  };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">Suppliers Directory</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Evaluate performance indexes, risk scores, and manage contracts.
          </p>
        </div>
        {user.role === 'admin' || user.role === 'procurement_officer' ? (
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary flex items-center gap-2 text-xs py-2.5"
          >
            <Plus size={16} />
            <span>Add Supplier</span>
          </button>
        ) : null}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
            <Search size={16} />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company name, GST, or contact..."
            className="input-field pl-10 text-xs py-2.5"
          />
        </div>

        <div className="relative w-full md:w-48">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
            <Filter size={15} />
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field pl-10 text-xs py-2.5 appearance-none cursor-pointer"
          >
            <option value="">All Categories</option>
            <option value="IT Equipment">IT Equipment</option>
            <option value="Furniture">Furniture</option>
            <option value="Electronics">Electronics</option>
            <option value="Office Supplies">Office Supplies</option>
          </select>
        </div>
      </div>

      {/* Vendors Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            Querying suppliers...
          </div>
        ) : vendors.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs">
            No registered suppliers found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                  <th className="p-4">Company</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Rating Index</th>
                  <th className="p-4">Risk Level</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vendors.map((vendor) => (
                  <tr key={vendor._id} className="border-b border-slate-200/30 dark:border-slate-800/20 table-row-hover">
                    <td className="p-4">
                      <div>
                        <h4 className="font-semibold text-slate-800 dark:text-slate-100">{vendor.companyName}</h4>
                        <span className="text-[10px] text-slate-400 block mt-0.5">{vendor.gstNumber}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 text-[10px] font-semibold">
                        {vendor.category}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5 font-bold">
                        <Star size={14} className="text-amber-400 fill-amber-400" />
                        <span>{vendor.vendorScore || 100}/100</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="relative group inline-block">
                        <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5 cursor-help ${getRiskColor(vendor.riskScore)}`}>
                          {vendor.riskScore >= 60 ? (
                            <ShieldAlert size={12} />
                          ) : vendor.riskScore >= 30 ? (
                            <AlertTriangle size={12} />
                          ) : (
                            <ShieldCheck size={12} />
                          )}
                          <span>Risk Score: {vendor.riskScore}</span>
                        </span>
                        
                        {/* Risk Factors Popover */}
                        <div className="absolute left-0 mt-2 hidden group-hover:block w-52 bg-slate-900 border border-slate-800 text-white rounded-xl shadow-xl z-30 p-3 text-[11px] leading-relaxed">
                          <h5 className="font-bold text-indigo-400 uppercase tracking-wider mb-1">Explainable Risk Factors:</h5>
                          <ul className="space-y-1 list-disc list-inside">
                            <li>Late Deliveries: {vendor.riskFactors?.lateDeliveries || 0}</li>
                            <li>Rejected Quotes: {vendor.riskFactors?.rejectedQuotations || 0}</li>
                            <li>Overdue Invoices: {vendor.riskFactors?.overdueInvoices || 0}</li>
                            <li>Complaints: {vendor.riskFactors?.complaintCount || 0}</li>
                          </ul>
                          <p className="mt-2 text-[10px] text-slate-400 italic">
                            *Composite Risk: {vendor.riskScore >= 60 ? 'HIGH' : vendor.riskScore >= 30 ? 'MEDIUM' : 'LOW'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        vendor.status === 'active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {vendor.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {user.role === 'admin' ? (
                        <button
                          onClick={() => toggleStatus(vendor._id, vendor.status)}
                          className="text-xs hover:underline text-indigo-600 dark:text-indigo-400 font-bold"
                        >
                          {vendor.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200/50 dark:border-slate-800/50 text-left">
            <h2 className="text-lg font-bold font-display mb-4">Add Supplier</h2>
            
            {formError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="input-field text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">Category</label>
                  <select
                    value={vendorCategory}
                    onChange={(e) => setVendorCategory(e.target.value)}
                    className="input-field text-xs py-2"
                  >
                    <option value="IT Equipment">IT Equipment</option>
                    <option value="Furniture">Furniture</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Office Supplies">Office Supplies</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">GST Number</label>
                  <input
                    type="text"
                    required
                    value={gstNumber}
                    onChange={(e) => setGstNumber(e.target.value)}
                    className="input-field text-xs py-2"
                    placeholder="GSTIN29AABBCC1234D"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">Contact Name</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="input-field text-xs py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">Phone</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="input-field text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input-field text-xs py-2"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">Address</label>
                <textarea
                  required
                  rows="2"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field text-xs py-2"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800/40">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-secondary text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary text-xs"
                >
                  Add Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VendorManagement;
