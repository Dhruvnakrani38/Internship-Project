import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, Sparkles, Plus, Trash2, Calendar, Users, AlertCircle } from 'lucide-react';
import axios from 'axios';

const RFQCreate = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [formError, setFormError] = useState('');

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('IT Equipment');
  const [deadline, setDeadline] = useState('');
  const [items, setItems] = useState([{ itemDescription: '', quantity: 1, unit: 'units' }]);
  const [assignedVendors, setAssignedVendors] = useState([]);

  // GenAI Prompt
  const [aiPrompt, setAiPrompt] = useState('');

  // Fetch active vendors
  useEffect(() => {
    const fetchVendors = async () => {
      try {
        setLoadingVendors(true);
        const res = await axios.get('http://localhost:5000/api/vendors');
        setVendors(res.data.filter(v => v.status === 'active'));
      } catch (error) {
        console.error('Error fetching vendors for RFQ assign:', error);
      } finally {
        setLoadingVendors(false);
      }
    };
    fetchVendors();
  }, []);

  const handleAddItem = () => {
    setItems(prev => [...prev, { itemDescription: '', quantity: 1, unit: 'units' }]);
  };

  const handleRemoveItem = (index) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index, field, value) => {
    setItems(prev => prev.map((item, i) => i === index ? { ...item, [field]: value } : item));
  };

  const toggleVendorAssignment = (id) => {
    setAssignedVendors(prev =>
      prev.includes(id) ? prev.filter(vId => vId !== id) : [...prev, id]
    );
  };

  const handleAIGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setLoadingAI(true);
    setFormError('');
    try {
      const response = await axios.post('http://localhost:5000/api/rfqs/ai-generate', { prompt: aiPrompt });
      const data = response.data;
      
      // Auto-populate form
      setTitle(data.title || '');
      setDescription(data.description || '');
      setCategory(data.category || 'IT Equipment');
      setItems(data.items || [{ itemDescription: '', quantity: 1, unit: 'units' }]);

      // Pre-calculate deadline date (today + deadlineDays)
      const days = data.deadlineDays || 14;
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + days);
      setDeadline(targetDate.toISOString().slice(0, 10));

      // Auto-assign matching category vendors
      const matching = vendors.filter(v => v.category === data.category).map(v => v._id);
      setAssignedVendors(matching);

      setAiPrompt('');
    } catch (error) {
      setFormError('Failed to generate RFQ. Fallback system error.');
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (items.some(item => !item.itemDescription || item.quantity <= 0)) {
      setFormError('Please fill in all item descriptions and verify quantities.');
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/rfqs', {
        title,
        description,
        category,
        items,
        deadline,
        assignedVendors
      });
      navigate('/rfqs');
    } catch (error) {
      setFormError(error.response?.data?.message || 'Failed to submit RFQ');
    }
  };

  return (
    <div className="p-8 mt-16 ml-64 w-[calc(100%-16rem)] min-h-[calc(100vh-4rem)] text-slate-800 dark:text-slate-200">
      
      {/* Title */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold font-display tracking-tight">Draft RFQ</h1>
        <p className="text-xs text-slate-400 mt-1">
          Initiate standard procurement requests and distribute invites to approved suppliers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Creation Form (Left Col) */}
        <div className="glass-card p-6 col-span-2">
          {formError && (
            <div className="mb-5 p-3.5 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl flex items-center gap-2.5 text-xs">
              <AlertCircle size={16} className="shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">Tender Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Bulk Laptops Procurement"
                  className="input-field text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field text-xs cursor-pointer"
                >
                  <option value="IT Equipment">IT Equipment</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Office Supplies">Office Supplies</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase">Overview Description</label>
              <textarea
                required
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Include key technical guidelines, requirements, and compliance parameters..."
                className="input-field text-xs"
              />
            </div>

            {/* Line Items Grid */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <label className="block text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                  Tender Line Items
                </label>
                <button
                  type="button"
                  onClick={handleAddItem}
                  className="btn-secondary text-[10px] px-3.5 py-1.5 font-bold flex items-center gap-1.5"
                >
                  <Plus size={12} /> Add Item
                </button>
              </div>

              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div key={idx} className="flex gap-3 items-center">
                    <input
                      type="text"
                      required
                      value={item.itemDescription}
                      onChange={(e) => handleItemChange(idx, 'itemDescription', e.target.value)}
                      placeholder="Item specification e.g. Dell Latitude 3440"
                      className="input-field flex-1 text-xs py-2"
                    />
                    <input
                      type="number"
                      required
                      min="1"
                      value={item.quantity}
                      onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value))}
                      className="input-field w-20 text-xs py-2 text-center"
                    />
                    <select
                      value={item.unit}
                      onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                      className="input-field w-24 text-xs py-2 text-center cursor-pointer"
                    >
                      <option value="units">units</option>
                      <option value="pcs">pcs</option>
                      <option value="boxes">boxes</option>
                      <option value="packs">packs</option>
                    </select>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-rose-500 p-2 hover:bg-rose-500/5 rounded-xl transition-colors shrink-0"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase flex items-center gap-1.5">
                <Calendar size={14} /> Submission Deadline
              </label>
              <input
                type="date"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="input-field text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-200/50 dark:border-slate-800/40">
              <button
                type="button"
                onClick={() => navigate('/rfqs')}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-primary text-xs flex items-center gap-2"
              >
                <FilePlus2 size={16} />
                <span>Save Draft RFQ</span>
              </button>
            </div>
          </form>
        </div>

        {/* AI Generator Sidebar panel */}
        <div className="space-y-6 col-span-1">
          {/* AI Generator Panel */}
          <div className="glass-card p-6 border border-indigo-500/10 shadow-lg shadow-indigo-500/5 relative overflow-hidden">
            <div className="absolute top-0 right-0 h-24 w-24 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
            <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-3">
              <Sparkles size={16} className="text-indigo-600 dark:text-indigo-400" />
              <span>AI RFQ Generator</span>
            </h3>
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 mb-4">
              Enter a simple description of what you need, and the AI will automatically create the title, detailed specification list, logical quantities, and suggest a category.
            </p>

            <textarea
              rows="3"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="e.g. Need 50 Dell laptops for developers and 15 ergonomic monitors for display setup..."
              className="input-field text-xs mb-4"
            />

            <button
              type="button"
              onClick={handleAIGenerate}
              disabled={loadingAI || !aiPrompt.trim()}
              className="w-full btn-primary text-xs py-2 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loadingAI ? (
                <>
                  <div className="animate-spin h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full" />
                  <span>Structuring Draft...</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>Generate Tender Specifications</span>
                </>
              )}
            </button>
          </div>

          {/* Supplier Assignment Panel */}
          <div className="glass-card p-6">
            <h3 className="font-display font-bold text-sm text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-3">
              <Users size={16} className="text-slate-500" />
              <span>Assign Suppliers</span>
            </h3>
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 mb-4">
              Select active vendors to receive invitation notifications once this RFQ is published.
            </p>

            {loadingVendors ? (
              <div className="text-center py-4 text-xs text-slate-400">Loading active list...</div>
            ) : vendors.length === 0 ? (
              <div className="text-center py-4 text-xs text-slate-400">No active suppliers.</div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {vendors.map(v => (
                  <label
                    key={v._id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-xs cursor-pointer hover:bg-slate-50/50 dark:hover:bg-slate-800/10 ${
                      assignedVendors.includes(v._id)
                        ? 'border-indigo-600 bg-indigo-600/5 text-indigo-600 dark:border-indigo-400 dark:bg-indigo-400/5 dark:text-indigo-400 font-semibold'
                        : 'border-slate-200/50 dark:border-slate-800/40 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{v.companyName}</p>
                      <span className="text-[10px] text-slate-400 font-bold block">{v.category}</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={assignedVendors.includes(v._id)}
                      onChange={() => toggleVendorAssignment(v._id)}
                      className="h-3.5 w-3.5 accent-indigo-600 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RFQCreate;
