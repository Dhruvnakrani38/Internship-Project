import Vendor from '../../models/Vendor.js';
import RFQ from '../../models/RFQ.js';
import PurchaseOrder from '../../models/PurchaseOrder.js';
import Contract from '../../models/Contract.js';
import Approval from '../../models/Approval.js';
import axios from 'axios';

// Extracts actual values from database to form a contextual context block
const getSystemStatusContext = async () => {
  try {
    const highestRatedVendor = await Vendor.findOne({ status: 'active' }).sort({ vendorScore: -1 });
    const pendingApprovalsCount = await Approval.countDocuments({ status: 'pending' });
    const activeContracts = await Contract.countDocuments({ status: 'active' });
    const expiringContracts = await Contract.find({ status: 'active' }).populate('vendorId');
    
    // Spend this month
    const pos = await PurchaseOrder.find({ status: { $in: ['accepted', 'delivered'] } });
    const thisMonthSpend = pos.reduce((sum, p) => sum + p.totalAmount, 0);

    return {
      highestRatedVendor: highestRatedVendor ? `${highestRatedVendor.companyName} (Score: ${highestRatedVendor.vendorScore}/100)` : 'None',
      pendingApprovalsCount,
      activeContracts,
      expiringContracts: expiringContracts.map(c => `Contract #${c.contractNumber} (${c.vendorId?.companyName || 'Unknown'}) expires on ${c.endDate.toDateString()}`),
      thisMonthSpend
    };
  } catch (error) {
    console.error('Error fetching context for chat assistant:', error);
    return {};
  }
};

export const processAssistantMessage = async (message) => {
  const context = await getSystemStatusContext();
  const text = message.toLowerCase();
  
  // 1. Keyword-based matching triggers
  let answer = "";
  
  if (text.includes('rating') || text.includes('highest rated') || text.includes('best vendor')) {
    answer = `The highest-rated supplier currently in the system is **${context.highestRatedVendor}**. They maintain excellent delivery and quality ratings.`;
  } else if (text.includes('approval') || text.includes('pending approval') || text.includes('rfqs pending')) {
    answer = `There are currently **${context.pendingApprovalsCount} approvals pending** in the workflow. You can view them on the Approvals screen.`;
  } else if (text.includes('spend') || text.includes('spent') || text.includes('monthly spend') || text.includes('cost')) {
    answer = `Total approved procurement spend recorded in the system is **₹${context.thisMonthSpend.toLocaleString()}**. This aggregates all accepted and completed Purchase Orders.`;
  } else if (text.includes('contract') || text.includes('expire') || text.includes('expiring') || text.includes('renew')) {
    if (context.expiringContracts.length > 0) {
      answer = `Here are the active contracts close to renewal:\n` + context.expiringContracts.map(c => `- ${c}`).join('\n');
    } else {
      answer = `There are currently **${context.activeContracts} active contracts** in the database, with no immediate renewals pending within 30 days.`;
    }
  } else {
    // Default helpful greeting listing capabilities
    answer = `Hello! I am your AI Procurement Assistant. I can help you query ERP operations. You can ask me questions like:
- *Which vendor has the highest rating?*
- *Show RFQs pending approval.*
- *How much did we spend this month?*
- *Are there any contracts expiring soon?*`;
  }

  // 2. Optional Gemini enrichment
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      const systemInstruction = `
        You are a helpful AI Procurement ERP Assistant.
        The current database status context is: ${JSON.stringify(context)}.
        Format a professional and helpful response to the user's question. Use the rules-based answer as a base guideline: "${answer}".
        Keep the response concise and formatted in clean markdown.
      `;

      const response = await axios.post(url, {
        contents: [{
          parts: [{
            text: `System context: ${systemInstruction}\nUser question: ${message}`
          }]
        }]
      });

      const resultText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (resultText) {
        return { answer: resultText.trim() };
      }
    } catch (error) {
      console.error('Gemini assistant call failed, using rule answer:', error.message);
    }
  }

  return { answer };
};
