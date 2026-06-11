import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileSignature, Plus, Calendar, Coins, ShieldAlert, Sparkles } from 'lucide-react';
import axios from 'axios';

const ContractManagement = () => {
  const { user } = useAuth();
  const [contracts, setContracts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form States
  const [contractNumber, setContractNumber] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [value, setValue] = useState('');
  const [formError, setFormError] = useState('');

  const fetchContractsAndVendors = async () => {
    try {
      setLoading(true);
      const cRes = await axios.get('http://localhost:5000/api/contracts');
      setContracts(cRes.data);

      if (user.role !== 'vendor') {
        const vRes = await axios.get('http://localhost:5000/api/vendors');
        setVendors(vRes.data.filter(v => v.status === 'active'));
        if (vRes.data.length > 0) {
          setVendorId(vRes.data[0]._id);
        }
      }
    } catch (error) {
      console.error('Error fetching contracts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContractsAndVendors();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      await axios.post('http://localhost:5000/api/contracts', {
        contractNumber,
        vendorId,
        startDate,
        endDate,
        value: Number(value)
      });

      // Clear & close
      setContractNumber('');
      setValue('');
      setStartDate('');
      setEndDate('');
      setShowModal(false);
      fetchContractsAndVendors();
    } catch (error) {
      setFormError(error.response?.data?.message || 'Failed to create contract');
    }
  };

  const isExpiringSoon = (end) => {
    const today = new Date();
    const expiry = new Date(end);
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= 30;
  };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">Enterprise Contracts</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Manage vendor agreements, valuations, and contract timeline renewals.
          </p>
        </div>
        {user.role === 'admin' || user.role === 'procurement_officer' ? (
          <button
            onClick={() => setShowModal(true)}
            className="btn-primary flex items-center gap-2 text-xs py-2.5"
          >
            <Plus size={16} />
            <span>Add Contract</span>
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          Querying contracts...
        </div>
      ) : contracts.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          No active agreements recorded.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {contracts.map((contract) => {
            const expiring = isExpiringSoon(contract.endDate);
            return (
              <div
                key={contract._id}
                className={`glass-card p-6 border relative transition-all duration-300 ${
                  expiring
                    ? 'border-rose-500/30 shadow-lg shadow-rose-500/5 bg-rose-500/[0.02]'
                    : 'border-slate-200/50 dark:border-slate-800/40'
                }`}
              >
                {/* Expiry Badge */}
                {expiring && (
                  <span className="absolute top-4 right-4 flex items-center gap-1 text-[10px] font-bold text-rose-500 bg-rose-500/10 px-2 py-0.5 rounded-full pulse-glow">
                    <ShieldAlert size={12} />
                    <span>Expiring Soon</span>
                  </span>
                )}

                {/* Contract Icon Header */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="h-10 w-10 rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 flex items-center justify-center">
                    <FileSignature size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                      {contract.contractNumber}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                      {contract.vendorId?.companyName || 'Unknown Vendor'}
                    </span>
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-200/50 dark:border-slate-800/20 text-xs">
                  {/* Valuation */}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Coins size={14} />
                      <span>Contract Value</span>
                    </span>
                    <span className="font-extrabold text-slate-800 dark:text-indigo-400">
                      ₹{contract.value.toLocaleString()}
                    </span>
                  </div>

                  {/* Start Date */}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Calendar size={14} />
                      <span>Start Date</span>
                    </span>
                    <span className="font-medium">
                      {new Date(contract.startDate).toLocaleDateString()}
                    </span>
                  </div>

                  {/* End Date */}
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <Calendar size={14} />
                      <span>Expiry Date</span>
                    </span>
                    <span className={`font-semibold ${expiring ? 'text-rose-500 font-bold' : ''}`}>
                      {new Date(contract.endDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-200/50 dark:border-slate-800/50 text-left">
            <h2 className="text-lg font-bold font-display mb-4">Create Contract</h2>

            {formError && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">
                  Contract Agreement Number
                </label>
                <input
                  type="text"
                  required
                  value={contractNumber}
                  onChange={(e) => setContractNumber(e.target.value)}
                  placeholder="CONT-2026-001"
                  className="input-field text-xs py-2"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">
                  Assigned Active Vendor
                </label>
                <select
                  value={vendorId}
                  onChange={(e) => setVendorId(e.target.value)}
                  className="input-field text-xs py-2 cursor-pointer"
                >
                  {vendors.map(v => (
                    <option key={v._id} value={v._id}>
                      {v.companyName} ({v.category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">
                  Valuation Value (INR)
                </label>
                <input
                  type="number"
                  required
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="2500000"
                  className="input-field text-xs py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="input-field text-xs py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 dark:text-slate-500 mb-1">
                    End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="input-field text-xs py-2"
                  />
                </div>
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
                  Create Contract
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContractManagement;
