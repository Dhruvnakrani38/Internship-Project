import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileSpreadsheet, Plus, FileEdit, Calendar, BadgePercent, Send, Sparkles } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';

const RFQList = () => {
  const { user } = useAuth();
  const [rfqs, setRfqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchRFQs = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost:5000/api/rfqs');
      setRfqs(res.data);
    } catch (error) {
      console.error('Error fetching RFQs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRFQs();

    // Check if redirect query triggers modal
    const params = new URLSearchParams(location.search);
    if (params.get('create') === 'true') {
      navigate('/rfqs/create');
    }
  }, [location]);

  const handlePublish = async (id) => {
    try {
      await axios.post(`http://localhost:5000/api/rfqs/${id}/publish`);
      fetchRFQs();
    } catch (error) {
      console.error('Error publishing RFQ:', error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'published':
        return 'bg-emerald-500/10 text-emerald-500';
      case 'closed':
        return 'bg-slate-500/10 text-slate-500';
      default:
        return 'bg-amber-500/10 text-amber-500';
    }
  };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">Request For Quotations</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            {user.role === 'vendor' 
              ? 'Receive bid invitations, review technical specifications, and submit pricing estimates.'
              : 'Draft specifications manually or auto-generate complete tender requirements using AI.'}
          </p>
        </div>
        {user.role === 'admin' || user.role === 'procurement_officer' ? (
          <Link
            to="/rfqs/create"
            className="btn-primary flex items-center gap-2 text-xs py-2.5"
          >
            <Plus size={16} />
            <span>New RFQ</span>
          </Link>
        ) : null}
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          Querying active tenders...
        </div>
      ) : rfqs.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">
          No RFQs found in database.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {rfqs.map((rfq) => (
            <div key={rfq._id} className="glass-card p-6 border border-slate-200/50 dark:border-slate-800/40 relative flex flex-col justify-between">
              
              {/* Status Badge */}
              <span className={`absolute top-4 right-4 text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${getStatusColor(rfq.status)}`}>
                {rfq.status}
              </span>

              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-9 w-9 rounded-xl bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 flex items-center justify-center">
                    <FileSpreadsheet size={18} />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100 truncate w-40">
                      {rfq.title}
                    </h3>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase mt-0.5">
                      {rfq.category}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-3 mb-6">
                  {rfq.description}
                </p>

                <div className="space-y-2.5 pt-3 border-t border-slate-200/50 dark:border-slate-800/20 text-xs">
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="flex items-center gap-1.5"><Calendar size={14} /> Deadline</span>
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {new Date(rfq.deadline).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="flex items-center gap-1.5"><BadgePercent size={14} /> Line Items</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {rfq.items?.length || 0} items
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons depending on role */}
              <div className="mt-6 pt-4 border-t border-slate-200/50 dark:border-slate-800/20 flex gap-2 justify-end">
                {user.role === 'vendor' ? (
                  <Link
                    to={`/rfqs/${rfq._id}/submit`}
                    className="btn-primary text-[10px] px-3.5 py-2 font-bold tracking-wide uppercase flex items-center gap-1.5"
                  >
                    <span>Bid Quote</span>
                    <Send size={12} />
                  </Link>
                ) : (
                  <>
                    {rfq.status === 'draft' && (
                      <button
                        onClick={() => handlePublish(rfq._id)}
                        className="btn-success text-[10px] px-3.5 py-2 font-bold flex items-center gap-1.5"
                      >
                        <Send size={12} />
                        <span>Publish</span>
                      </button>
                    )}
                    <Link
                      to={`/rfqs/${rfq._id}/compare`}
                      className="btn-secondary text-[10px] px-3.5 py-2 font-bold"
                    >
                      Compare Bids
                    </Link>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RFQList;
