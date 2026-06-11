import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { History, Shield, Calendar, Activity } from 'lucide-react';
import axios from 'axios';

const ActivityLogs = () => {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        const res = await axios.get('http://localhost:5000/api/logs');
        setLogs(res.data);
      } catch (error) {
        console.error('Error fetching activity logs:', error);
      } finally {
        setLoading(false);
      }
    };
    if (user.role === 'admin' || user.role === 'procurement_officer') {
      fetchLogs();
    }
  }, [user]);

  if (user.role !== 'admin' && user.role !== 'procurement_officer') {
    return <div className="p-8 text-center text-xs text-rose-500">Access Denied. Admins and Officers only.</div>;
  }

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-display tracking-tight">System Audit Log</h1>
        <p className="text-xs text-slate-400 mt-1">
          Historical record of system activities, state transitions, and user logins.
        </p>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400 text-xs">Querying audit trail...</div>
      ) : logs.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-xs">No logs recorded.</div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                  <th className="p-4">Timestamp</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Action</th>
                  <th className="p-4">Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log._id} className="border-b border-slate-200/30 dark:border-slate-800/20 table-row-hover">
                    <td className="p-4 font-mono text-slate-400 text-[10px]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-4">
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{log.userId?.name || 'System'}</span>
                        <span className="text-[10px] text-slate-400 block mt-0.5 capitalize">{log.userId?.role.replace('_', ' ')}</span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400 font-bold text-[10px]">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500 dark:text-slate-400 leading-normal">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ActivityLogs;
