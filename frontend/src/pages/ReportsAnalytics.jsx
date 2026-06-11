import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { TrendingUp, Sparkles, Filter, ChevronRight } from 'lucide-react';
import axios from 'axios';

const ReportsAnalytics = () => {
  const { user } = useAuth();
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('IT Equipment');

  useEffect(() => {
    const fetchForecast = async () => {
      try {
        setLoading(true);
        const res = await axios.get('http://localhost:5000/api/analytics/spend-forecast');
        setPredictions(res.data.predictions);
      } catch (error) {
        console.error('Error fetching forecasts:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchForecast();
  }, []);

  if (loading) {
    return <div className="text-center py-12 text-xs text-slate-400">Loading AI projections...</div>;
  }

  // Format Recharts Data
  const formatChartData = () => {
    if (!predictions || !predictions[selectedCategory]) return [];
    
    const catData = predictions[selectedCategory];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
    const chartPoints = [];

    // Historical Points
    catData.historical.forEach((val, idx) => {
      chartPoints.push({
        month: months[idx] || `M${idx + 1}`,
        'Actual Spend': val,
        'Forecast Spend': null
      });
    });

    // Forecast Point (Month 7)
    // Map last historical point as starting forecast point
    chartPoints[chartPoints.length - 1]['Forecast Spend'] = catData.historical[catData.historical.length - 1];
    
    chartPoints.push({
      month: 'Jul (Forecast)',
      'Actual Spend': null,
      'Forecast Spend': catData.forecast
    });

    return chartPoints;
  };

  const chartData = formatChartData();
  const catData = predictions?.[selectedCategory] || { forecast: 0, historical: [] };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold font-display tracking-tight">AI Predictive Spend Analytics</h1>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Visualizing historical categories and fit line spend projections using Linear Regression.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Chart Panel (Left Col) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <TrendingUp size={16} className="text-indigo-600 dark:text-indigo-400" />
                <span>Category Spend Curve</span>
              </h3>

              {/* Selector */}
              <div className="relative w-48">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Filter size={14} />
                </span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="input-field pl-9 text-xs py-1.5 appearance-none cursor-pointer"
                >
                  <option value="IT Equipment">IT Equipment</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Office Supplies">Office Supplies</option>
                </select>
              </div>
            </div>

            {/* Recharts Container */}
            <div className="h-72 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" className="dark:stroke-slate-800/40" />
                  <XAxis dataKey="month" stroke="#9ca3af" fontSize={10} tickLine={false} />
                  <YAxis stroke="#9ca3af" fontSize={10} tickLine={false} tickFormatter={(value) => `₹${value.toLocaleString()}`} />
                  <Tooltip
                    formatter={(value) => [`₹${Number(value).toLocaleString()}`]}
                    contentStyle={{
                      backgroundColor: 'rgba(15, 23, 42, 0.9)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      borderRadius: '12px',
                      color: '#fff'
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="Actual Spend"
                    stroke="#4f46e5"
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Forecast Spend"
                    stroke="#10b981"
                    strokeDasharray="5 5"
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Prediction Summary Sidebar (Right Col) */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 border border-indigo-500/10 shadow-lg shadow-indigo-500/5">
            <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
              <Sparkles size={16} className="text-indigo-600 dark:text-indigo-400" />
              <span>AI Spend Insights</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <span className="text-slate-400 block text-[9px] font-bold uppercase">Selected Category</span>
                <p className="font-bold text-sm mt-0.5">{selectedCategory}</p>
              </div>

              <div>
                <span className="text-slate-400 block text-[9px] font-bold uppercase">Estimated July Budget Forecast</span>
                <p className="font-extrabold text-lg text-emerald-500 mt-1">
                  ₹{catData.forecast.toLocaleString()}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200/50 dark:border-slate-800/20 leading-relaxed text-slate-500 dark:text-slate-400">
                <p className="mb-2">
                  *Projections are derived dynamically by fitting historical monthly patterns against standard ML regression curves.
                </p>
                <p>
                  Actual spending represents approved invoice settlements from completed Purchase Orders.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsAnalytics;
