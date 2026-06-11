import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FileSpreadsheet, Send, Calendar, Clock, DollarSign } from 'lucide-react';
import axios from 'axios';

const QuotationSubmit = () => {
  const { rfqId } = useParams();
  const navigate = useNavigate();
  const [rfq, setRfq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Submission details
  const [prices, setPrices] = useState({}); // item idx/id mapped to pricePerUnit
  const [deliveryTimeline, setDeliveryTimeline] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const fetchRFQ = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/rfqs/${rfqId}`);
        setRfq(res.data);
        // Initialize pricing empty
        const initialPrices = {};
        res.data.items.forEach((item, idx) => {
          initialPrices[idx] = '';
        });
        setPrices(initialPrices);
      } catch (err) {
        console.error('Error fetching RFQ details:', err);
        setError('Failed to fetch invitation details.');
      } finally {
        setLoading(false);
      }
    };
    fetchRFQ();
  }, [rfqId]);

  const handlePriceChange = (idx, value) => {
    setPrices(prev => ({ ...prev, [idx]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const pricing = rfq.items.map((item, idx) => {
      const p = Number(prices[idx]);
      return {
        itemDescription: item.itemDescription,
        pricePerUnit: p,
        total: p * item.quantity
      };
    });

    if (pricing.some(p => p.pricePerUnit <= 0)) {
      setError('Please provide a valid unit price for all items.');
      setSubmitting(false);
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/quotations', {
        rfqId,
        pricing,
        deliveryTimeline: Number(deliveryTimeline),
        notes
      });
      navigate('/rfqs');
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-xs text-slate-400">Loading tender data...</div>;
  }

  if (!rfq) {
    return <div className="text-center py-12 text-xs text-rose-500">{error || 'Tender invitation not found.'}</div>;
  }

  const calculateSubtotal = () => {
    return rfq.items.reduce((sum, item, idx) => {
      const uPrice = Number(prices[idx]) || 0;
      return sum + (uPrice * item.quantity);
    }, 0);
  };

  const subtotal = calculateSubtotal();
  const tax = Math.round(subtotal * 0.18);
  const total = subtotal + tax;

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Title */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-display tracking-tight">Quotation Bid Submission</h1>
        <p className="text-xs text-slate-400 mt-1">
          Provide pricing estimates, timeline details, and remarks for tender: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{rfq.title}</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Bid Form */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6">
            <h3 className="font-display font-bold text-sm text-indigo-600 dark:text-indigo-400 uppercase tracking-wider mb-4">
              Pricing Details (Tender Line Items)
            </h3>

            {error && (
              <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-xs">
                {error}
              </div>
            )}

            <div className="space-y-4">
              {rfq.items.map((item, idx) => (
                <div key={idx} className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between pb-4 border-b border-slate-200/40 dark:border-slate-800/20">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">{item.itemDescription}</p>
                    <span className="text-[10px] text-slate-400 block mt-0.5">Quantity: {item.quantity} {item.unit}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 font-medium">Unit Price:</span>
                    <div className="relative w-32">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 text-xs">₹</span>
                      <input
                        type="number"
                        required
                        value={prices[idx]}
                        onChange={(e) => handlePriceChange(idx, e.target.value)}
                        placeholder="0.00"
                        className="input-field text-xs py-1.5 pl-7 text-right"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-6 grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase flex items-center gap-1.5">
                <Clock size={14} /> Delivery Turnaround (Days)
              </label>
              <input
                type="number"
                required
                min="1"
                value={deliveryTimeline}
                onChange={(e) => setDeliveryTimeline(e.target.value)}
                placeholder="e.g. 7"
                className="input-field text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase flex items-center gap-1.5">
                <Calendar size={14} /> Tender Deadline
              </label>
              <input
                type="text"
                disabled
                value={new Date(rfq.deadline).toLocaleDateString()}
                className="input-field text-xs bg-slate-100 dark:bg-slate-800 cursor-not-allowed text-slate-400"
              />
            </div>
          </div>

          <div className="glass-card p-6">
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">Cover Letter / Terms Remarks</label>
            <textarea
              rows="3"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="State any specific assumptions, delivery constraints, or item brand details..."
              className="input-field text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate('/rfqs')}
              className="btn-secondary text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary text-xs flex items-center gap-2"
            >
              <Send size={14} />
              <span>{submitting ? 'Submitting Bid...' : 'Submit Quotation Bid'}</span>
            </button>
          </div>
        </form>

        {/* Pricing Summary (Right Col) */}
        <div className="glass-card p-6 h-fit space-y-4 col-span-1">
          <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100">Bid Valuation Summary</h3>
          
          <div className="space-y-2.5 pt-3 text-xs">
            <div className="flex justify-between items-center text-slate-500">
              <span>Subtotal:</span>
              <span className="font-medium">₹{subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center text-slate-500">
              <span>Taxes (18% GST):</span>
              <span className="font-medium">₹{tax.toLocaleString()}</span>
            </div>
            <div className="border-t border-slate-200/50 dark:border-slate-800/40 pt-2 flex justify-between items-center text-sm font-bold">
              <span>Total Bid Amount:</span>
              <span className="text-indigo-600 dark:text-indigo-400">₹{total.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuotationSubmit;
