import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  ShieldAlert,
  Sparkles,
  TrendingUp,
  FileCheck2,
  FilePlus2,
  UserCheck,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import axios from 'axios';

const Dashboard = () => {
  const { user, socket } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeInsightIndex, setActiveInsightIndex] = useState(0);

  // Fetch Dashboard data
  const fetchDashboardData = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/dashboard');
      setData(response.data);
    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  // Subscribe to sockets for live refresh
  useEffect(() => {
    if (socket) {
      socket.on('new_notification', () => {
        fetchDashboardData(); // hot refresh metrics on updates
      });
      socket.on('global_activity', () => {
        fetchDashboardData();
      });
      return () => {
        socket.off('new_notification');
        socket.off('global_activity');
      };
    }
  }, [socket]);

  // Auto-rotating carousel timer
  useEffect(() => {
    if (data?.insights && data.insights.length > 1) {
      const timer = setInterval(() => {
        setActiveInsightIndex(prev => (prev + 1) % data.insights.length);
      }, 5000);
      return () => clearInterval(timer);
    }
  }, [data]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-500">
        <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full mb-2" />
        <span className="ml-3 font-medium">Loading Procurement Core...</span>
      </div>
    );
  }

  const { health, insights, notifications } = data || {
    health: { healthScore: 85, status: 'Good', components: { approvalEfficiency: 85, vendorPerformance: 85, costOptimization: 85, deliverySuccess: 85 } },
    insights: [],
    notifications: []
  };

  // SVG Circle Parameters for Health Score Gauge
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (health.healthScore / 100) * circumference;

  const getSeverityStyle = (severity) => {
    switch (severity) {
      case 'high':
        return 'border-rose-500/20 bg-rose-500/5 text-rose-500';
      case 'medium':
        return 'border-amber-500/20 bg-amber-500/5 text-amber-500';
      default:
        return 'border-indigo-500/20 bg-indigo-500/5 text-indigo-500';
    }
  };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight">Procurement Console</h1>
          <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
            Role: <span className="text-indigo-600 dark:text-indigo-400 font-semibold uppercase">{user.role.replace('_', ' ')}</span> | Monitoring live activity logs.
          </p>
        </div>
        
        {/* Quick action buttons depending on roles */}
        <div className="flex gap-3">
          {user.role === 'procurement_officer' && (
            <>
              <Link to="/rfqs?create=true" className="btn-primary flex items-center gap-2 text-xs py-2.5">
                <FilePlus2 size={16} />
                <span>Create RFQ</span>
              </Link>
              <Link to="/vendors" className="btn-secondary flex items-center gap-2 text-xs py-2.5">
                <UserCheck size={16} />
                <span>Manage Suppliers</span>
              </Link>
            </>
          )}
          {user.role === 'vendor' && (
            <>
              <Link to="/rfqs" className="btn-primary flex items-center gap-2 text-xs py-2.5">
                <FileCheck2 size={16} />
                <span>View RFQ Invitations</span>
              </Link>
              <Link to="/invoices" className="btn-secondary flex items-center gap-2 text-xs py-2.5">
                <Receipt size={16} />
                <span>Upload Invoice</span>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* Flagship KPI Health Gauge */}
        <div className="glass-card p-6 flex flex-col items-center justify-between text-center col-span-1">
          <h3 className="font-display font-bold text-sm text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2 self-start">
            Procurement Health Score
          </h3>
          
          <div className="relative flex items-center justify-center my-4">
            <svg className="w-36 h-36 transform -rotate-90">
              {/* Back Circle */}
              <circle
                cx="72"
                cy="72"
                r={radius}
                className="stroke-slate-100 dark:stroke-slate-800"
                strokeWidth="10"
                fill="transparent"
              />
              {/* Score Arc */}
              <circle
                cx="72"
                cy="72"
                r={radius}
                className="stroke-indigo-600 dark:stroke-indigo-400"
                strokeWidth="10"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="text-3xl font-extrabold font-display leading-none">{health.healthScore}</span>
              <span className="text-[10px] text-slate-400 font-bold uppercase mt-1">out of 100</span>
            </div>
          </div>

          <div className="mt-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400">
              {health.status} Status
            </span>
          </div>
        </div>

        {/* Detailed KPI Component metrics */}
        <div className="glass-card p-6 col-span-1">
          <h3 className="font-display font-bold text-sm text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-6">
            Score Components Breakdown
          </h3>
          
          <div className="space-y-4">
            {[
              { label: 'Approval Efficiency', score: health.components.approvalEfficiency, color: 'bg-indigo-500' },
              { label: 'Vendor Performance', score: health.components.vendorPerformance, color: 'bg-emerald-500' },
              { label: 'Cost Optimization', score: health.components.costOptimization, color: 'bg-violet-500' },
              { label: 'Delivery Success', score: health.components.deliverySuccess, color: 'bg-amber-500' }
            ].map((comp, idx) => (
              <div key={idx}>
                <div className="flex justify-between text-xs font-medium mb-1.5">
                  <span className="text-slate-500 dark:text-slate-400">{comp.label}</span>
                  <span className="font-bold">{comp.score}%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800/80 rounded-full overflow-hidden">
                  <div className={`h-full ${comp.color} rounded-full`} style={{ width: `${comp.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live AI Insights Carousel */}
        <div className="glass-card p-6 col-span-1 flex flex-col justify-between overflow-hidden relative border border-indigo-500/10 shadow-lg shadow-indigo-500/5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-display font-bold text-sm text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center gap-2">
              <Sparkles size={16} className="text-indigo-600 dark:text-indigo-400 animate-pulse" />
              <span>AI Procurement Insights</span>
            </h3>
            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase">Live</span>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-[120px]">
            <AnimatePresence mode="wait">
              {insights.length > 0 ? (
                <motion.div
                  key={activeInsightIndex}
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -50 }}
                  transition={{ duration: 0.3 }}
                  className={`p-4 rounded-xl border w-full text-xs leading-relaxed ${getSeverityStyle(
                    insights[activeInsightIndex].type === 'contract_expiry' ? 'high' : 'medium'
                  )}`}
                >
                  <h4 className="font-bold mb-1.5 flex items-center gap-2">
                    <ShieldAlert size={14} />
                    <span>{insights[activeInsightIndex].title}</span>
                  </h4>
                  <p>{insights[activeInsightIndex].description}</p>
                </motion.div>
              ) : (
                <div className="text-slate-400 text-xs">No active alerts. Systems normal.</div>
              )}
            </AnimatePresence>
          </div>

          {/* Dots Indicator */}
          <div className="flex justify-center gap-1.5 mt-4">
            {insights.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveInsightIndex(i)}
                className={`h-1.5 w-1.5 rounded-full transition-all ${
                  i === activeInsightIndex ? 'bg-indigo-600 w-3' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Notifications Feed & Quick Activity logs */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Alert Notifications Feed */}
        <div className="glass-card p-6">
          <h3 className="font-display font-bold text-sm text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">
            System Event Notifications
          </h3>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No recent events logged.
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n._id}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800/40 text-xs ${
                    n.read ? 'bg-transparent opacity-65' : 'bg-indigo-600/5 border-l-4 border-l-indigo-600'
                  }`}
                >
                  <div className="mt-0.5">
                    {n.type === 'rfq' && <AlertTriangle className="text-amber-500" size={16} />}
                    {n.type === 'approval' && <FileCheck2 className="text-indigo-500" size={16} />}
                    {n.type === 'invoice' && <CheckCircle2 className="text-emerald-500" size={16} />}
                  </div>
                  <div className="flex-1">
                    <p className={`leading-normal ${!n.read ? 'font-semibold' : ''}`}>{n.message}</p>
                    <span className="text-[10px] text-slate-400 mt-1 block">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Dashboard Quick Navigation Info Card */}
        <div className="glass-card p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-sm text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-4">
              Procurement Workflow Flowchart
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 mb-6">
              Track the full lifecycle of purchase requests inside VendorBridge:
            </p>
            
            <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-bold">
              <div className="p-2 bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 rounded-lg">
                1. Draft RFQ
              </div>
              <div className="p-2 bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 rounded-lg">
                2. Vendor Bid
              </div>
              <div className="p-2 bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 rounded-lg">
                3. Approvals
              </div>
              <div className="p-2 bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 rounded-lg">
                4. PO/Invoice
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-slate-200/50 dark:border-slate-800/40 flex justify-between items-center">
            <span className="text-xs text-slate-400">Check analytics charts for details</span>
            <Link to="/reports" className="text-xs text-indigo-600 dark:text-indigo-400 font-bold hover:underline flex items-center gap-1.5">
              <span>View Predictions</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
