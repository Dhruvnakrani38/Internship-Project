import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileCheck2, UserCheck, ShieldAlert, Sparkles, CheckCircle, AlertOctagon, Undo2 } from 'lucide-react';
import axios from 'axios';

const ApprovalWorkflow = () => {
  const { user, socket } = useAuth();
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Action details
  const [activeApproval, setActiveApproval] = useState(null);
  const [comments, setComments] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost:5000/api/approvals');
      setApprovals(res.data);
    } catch (error) {
      console.error('Error fetching approvals:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, [user]);

  // Subscribe to live notification checks
  useEffect(() => {
    if (socket) {
      socket.on('new_notification', () => {
        fetchApprovals();
      });
      return () => {
        socket.off('new_notification');
      };
    }
  }, [socket]);

  const handleAction = async (id, action) => {
    setSubmittingAction(true);
    try {
      await axios.post(`http://localhost:5000/api/approvals/${id}/action`, {
        action,
        comments
      });
      // Clear & reload
      setComments('');
      setActiveApproval(null);
      fetchApprovals();
    } catch (error) {
      console.error('Error updating approval status:', error);
    } finally {
      setSubmittingAction(false);
    }
  };

  const getLevelName = (lvl) => {
    if (lvl === 1) return 'Level 1: Operations Manager';
    if (lvl === 2) return 'Level 2: Finance Department';
    return 'Level 3: Executive Admin';
  };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-display tracking-tight">Enterprise Approvals</h1>
        <p className="text-xs text-slate-400 mt-1">
          Review pending tenders, audit line items, and perform approval actions.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          Querying pending requests...
        </div>
      ) : approvals.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          No pending approvals at your stage.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* List panel (Left 2 columns) */}
          <div className="lg:col-span-2 space-y-6">
            {approvals.map((app) => {
              const totalCost = app.quotationId?.pricing.reduce((sum, item) => sum + item.total, 0) || 0;
              return (
                <div
                  key={app._id}
                  onClick={() => {
                    setActiveApproval(app);
                    setComments('');
                  }}
                  className={`glass-card p-6 border transition-all duration-200 cursor-pointer ${
                    activeApproval?._id === app._id
                      ? 'border-indigo-600 bg-indigo-600/[0.02] dark:border-indigo-400'
                      : 'border-slate-200/50 dark:border-slate-800/40'
                  }`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 flex items-center justify-center">
                        <FileCheck2 size={20} />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                          {app.rfqId?.title}
                        </h3>
                        <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-wide">
                          Bid Vendor: {app.quotationId?.vendorId?.companyName || 'Unknown Vendor'}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400">
                      {getLevelName(app.currentLevel)}
                    </span>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-200/50 dark:border-slate-800/20 text-xs">
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Total Value:</span>
                      <span className="font-extrabold text-slate-800 dark:text-indigo-400">
                        ₹{totalCost.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-slate-400">
                      <span>Estimated Delivery:</span>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {app.quotationId?.deliveryTimeline} Days
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Action side panel (Right column) */}
          <div className="lg:col-span-1">
            {activeApproval ? (
              <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-800/40 sticky top-24">
                <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 mb-4 pb-2 border-b border-slate-200/50 dark:border-slate-800/20">
                  Review Action Console
                </h3>

                <div className="space-y-4 mb-6">
                  <div className="text-xs">
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Target Level</span>
                    <p className="font-bold text-indigo-600 dark:text-indigo-400 mt-0.5">
                      {getLevelName(activeApproval.currentLevel)}
                    </p>
                  </div>

                  <div className="text-xs">
                    <span className="text-slate-400 block text-[9px] font-bold uppercase">Estimated Bid Total</span>
                    <p className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">
                      ₹{(activeApproval.quotationId?.pricing.reduce((sum, item) => sum + item.total, 0) || 0).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Comments */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">Decision Comments</label>
                  <textarea
                    rows="3"
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Enter review notes, objections, or clearance remarks..."
                    className="input-field text-xs"
                  />
                </div>

                <div className="space-y-2.5">
                  <button
                    onClick={() => handleAction(activeApproval._id, 'approved')}
                    disabled={submittingAction}
                    className="w-full btn-success text-xs py-2 flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={15} />
                    <span>Approve Proposal</span>
                  </button>

                  <button
                    onClick={() => handleAction(activeApproval._id, 'changes_requested')}
                    disabled={submittingAction}
                    className="w-full btn-secondary text-xs py-2 flex items-center justify-center gap-2"
                  >
                    <Undo2 size={15} />
                    <span>Request Changes</span>
                  </button>

                  <button
                    onClick={() => handleAction(activeApproval._id, 'rejected')}
                    disabled={submittingAction}
                    className="w-full btn-danger text-xs py-2 flex items-center justify-center gap-2"
                  >
                    <AlertOctagon size={15} />
                    <span>Reject Tender</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                Select an approval item from the directory to initiate action.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ApprovalWorkflow;
