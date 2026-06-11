import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FileCode,
  Sparkles,
  Award,
  Clock,
  Coins,
  ShieldAlert,
  ArrowRight,
  ThumbsUp,
  AlertTriangle
} from 'lucide-react';
import axios from 'axios';

const QuotationCompare = () => {
  const { rfqId } = useParams();
  const navigate = useNavigate();
  const [rfq, setRfq] = useState(null);
  const [quotations, setQuotations] = useState([]);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [anomalyChecks, setAnomalyChecks] = useState({});

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        // Fetch RFQ
        const rfqRes = await axios.get(`http://localhost:5000/api/rfqs/${rfqId}`);
        setRfq(rfqRes.data);

        // Fetch Bids
        const qRes = await axios.get(`http://localhost:5000/api/quotations/rfq/${rfqId}`);
        setQuotations(qRes.data);
        if (qRes.data.length > 0) {
          setSelectedQuotation(qRes.data[0]._id);
        }

        // Fetch AI Analysis
        try {
          const aiRes = await axios.get(`http://localhost:5000/api/quotations/rfq/${rfqId}/compare`);
          setAiAnalysis(aiRes.data);
          
          // If recommendation exists, auto-select recommended quotation
          if (aiRes.data.recommendedId) {
            const recommended = qRes.data.find(q => q.vendorId._id.toString() === aiRes.data.recommendedId.toString());
            if (recommended) {
              setSelectedQuotation(recommended._id);
            }
          }
        } catch (err) {
          console.error('Error fetching AI quote analysis:', err);
        }
      } catch (err) {
        console.error('Error fetching compare data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [rfqId]);

  // Run anomaly checking on selection
  useEffect(() => {
    const checkAnomalies = async () => {
      if (!selectedQuotation || !rfq) return;
      const quote = quotations.find(q => q._id === selectedQuotation);
      if (!quote) return;

      try {
        // Send dummy quote payload to run anomaly checking on client
        const res = await axios.post('http://localhost:5000/api/quotations', {
          rfqId: rfq._id,
          pricing: quote.pricing,
          deliveryTimeline: quote.deliveryTimeline,
          notes: quote.notes
        });
        setAnomalyChecks(prev => ({
          ...prev,
          [selectedQuotation]: res.data.anomalies
        }));
      } catch (e) {
        console.error('Error running check:', e);
      }
    };
    checkAnomalies();
  }, [selectedQuotation, rfq, quotations]);

  const handleDispatchApproval = async () => {
    if (!selectedQuotation) return;
    setSubmittingApproval(true);
    try {
      await axios.post('http://localhost:5000/api/approvals/submit', {
        rfqId,
        quotationId: selectedQuotation
      });
      navigate('/rfqs');
    } catch (error) {
      console.error('Error dispatching approval:', error);
    } finally {
      setSubmittingApproval(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-xs text-slate-400">Comparing vendor quotes...</div>;
  }

  if (quotations.length === 0) {
    return (
      <div className="p-8 mt-16 ml-64 text-center text-slate-400 text-xs">
        No bids have been submitted for this RFQ yet.
      </div>
    );
  }

  // Calculate quick metrics
  const parsedBids = quotations.map(q => {
    const totalCost = q.pricing.reduce((sum, item) => sum + item.total, 0);
    return { id: q._id, totalCost, delivery: q.deliveryTimeline };
  });

  const lowestCost = [...parsedBids].sort((a, b) => a.totalCost - b.totalCost)[0].id;
  const fastestDelivery = [...parsedBids].sort((a, b) => a.delivery - b.delivery)[0].id;
  
  const recommendedVendorId = aiAnalysis?.recommendedId;

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Title */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-display tracking-tight">Bid Comparison Workspace</h1>
        <p className="text-xs text-slate-400 mt-1">
          Compare pricing variables, delivery schedules, and dispatch recommendations to managers.
        </p>
      </div>

      {/* AI Recommendations panel */}
      {aiAnalysis && aiAnalysis.insights && (
        <div className="glass-card p-6 border border-indigo-500/10 shadow-lg shadow-indigo-500/5 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 h-24 w-24 bg-indigo-500/5 rounded-full blur-xl" />
          
          <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-4">
            <Sparkles size={16} className="text-indigo-600 dark:text-indigo-400 animate-pulse" />
            <span>AI Analytical Recommendations</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiAnalysis.insights.map((insight, idx) => {
              const getIcon = (type) => {
                if (type === 'best_price') return <Coins size={16} className="text-emerald-500" />;
                if (type === 'best_delivery') return <Clock size={16} className="text-amber-500" />;
                if (type === 'risk_warning') return <ShieldAlert size={16} className="text-rose-500" />;
                return <Award size={16} className="text-indigo-500" />;
              };

              const getCardStyle = (type) => {
                if (type === 'best_overall') return 'border-indigo-500/20 bg-indigo-500/5 text-indigo-700 dark:text-indigo-300 font-medium';
                if (type === 'risk_warning') return 'border-rose-500/20 bg-rose-500/5 text-rose-700 dark:text-rose-300';
                return 'border-slate-200/50 dark:border-slate-800/40 bg-transparent text-slate-600 dark:text-slate-300';
              };

              return (
                <div key={idx} className={`p-4 rounded-xl border flex gap-3 text-xs leading-relaxed ${getCardStyle(insight.type)}`}>
                  <div className="mt-0.5">{getIcon(insight.type)}</div>
                  <div>
                    <h4 className="font-bold mb-1 uppercase tracking-wider text-[10px]">
                      {insight.type.replace('_', ' ')}: {insight.companyName}
                    </h4>
                    <p>{insight.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Compare Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Matrix Grid (Left Col) */}
        <div className="xl:col-span-2 space-y-6">
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-950/20 text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                    <th className="p-4">Vendor Bidding</th>
                    <th className="p-4">Delivery</th>
                    <th className="p-4">Item Details</th>
                    <th className="p-4 text-right">Bid Total</th>
                    <th className="p-4 text-center">Select</th>
                  </tr>
                </thead>
                <tbody>
                  {quotations.map((quote) => {
                    const totalCost = quote.pricing.reduce((sum, item) => sum + item.total, 0);
                    const isBestPrice = quote._id === lowestCost;
                    const isBestDelivery = quote._id === fastestDelivery;
                    const isBestOverall = recommendedVendorId && quote.vendorId._id.toString() === recommendedVendorId.toString();

                    return (
                      <tr key={quote._id} className="border-b border-slate-200/30 dark:border-slate-800/20 table-row-hover">
                        <td className="p-4">
                          <div>
                            <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
                              <span>{quote.vendorId.companyName}</span>
                              {isBestOverall && (
                                <span className="text-indigo-600 dark:text-indigo-400" title="AI Recommended">
                                  <Sparkles size={12} className="fill-indigo-600/10 dark:fill-indigo-400/10" />
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 block mt-0.5">Rating: {quote.vendorId.vendorScore}/100</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-medium">{quote.deliveryTimeline} Days</span>
                        </td>
                        <td className="p-4">
                          <span className="text-slate-500 dark:text-slate-400">{quote.pricing.length} line items</span>
                        </td>
                        <td className="p-4 text-right font-extrabold text-slate-800 dark:text-slate-100">
                          ₹{totalCost.toLocaleString()}
                        </td>
                        <td className="p-4 text-center">
                          <input
                            type="radio"
                            name="selectedQuotation"
                            checked={selectedQuotation === quote._id}
                            onChange={() => setSelectedQuotation(quote._id)}
                            className="h-4 w-4 accent-indigo-600 cursor-pointer"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Selected Bid Details & Anomaly Panel (Right Col) */}
        <div className="xl:col-span-1 space-y-6">
          {selectedQuotation && (
            <div className="glass-card p-6 border border-slate-200/50 dark:border-slate-800/40">
              <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 mb-4 pb-2 border-b border-slate-200/50 dark:border-slate-800/20">
                Bid Selection Summary
              </h3>

              {/* Anomaly / Suspicious Price warnings */}
              {anomalyChecks[selectedQuotation] && anomalyChecks[selectedQuotation].isAnomaly && (
                <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl flex items-start gap-2.5 text-xs leading-snug">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-bold">ML Pricing Anomaly Flagged!</h5>
                    <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-1">
                      {anomalyChecks[selectedQuotation].items?.find(i => i.isAnomaly)?.reason || 'Prices exceed normal margins.'}
                    </p>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {/* Selected Vendor Bidding details */}
                <div className="text-xs">
                  <span className="text-slate-400 block uppercase tracking-wider text-[9px] font-bold">Selected Vendor</span>
                  <p className="font-bold text-slate-800 dark:text-slate-100 text-sm mt-0.5">
                    {quotations.find(q => q._id === selectedQuotation)?.vendorId.companyName}
                  </p>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-200/50 dark:border-slate-800/20 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Total Bid Amount:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">
                      ₹{quotations.find(q => q._id === selectedQuotation)?.pricing.reduce((sum, item) => sum + item.total, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Proposed Delivery:</span>
                    <span className="font-semibold">{quotations.find(q => q._id === selectedQuotation)?.deliveryTimeline} Days</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDispatchApproval}
                  disabled={submittingApproval}
                  className="w-full btn-primary text-xs py-2.5 flex items-center justify-center gap-2 mt-4"
                >
                  <ThumbsUp size={15} />
                  <span>{submittingApproval ? 'Submitting...' : 'Dispatch to Approvals'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default QuotationCompare;
