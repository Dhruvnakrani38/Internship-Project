import axios from 'axios';
import Quotation from '../../models/Quotation.js';
import Vendor from '../../models/Vendor.js';

// Fallback rules-based quotation comparison
const compareQuotationsFallback = (rfq, quotations, vendorsMap) => {
  if (quotations.length === 0) return { insights: [], recommendedId: null };

  const parsedQuotes = quotations.map(q => {
    const vendor = vendorsMap[q.vendorId.toString()] || { companyName: 'Unknown Vendor', vendorScore: 80 };
    const totalCost = q.pricing.reduce((sum, item) => sum + item.total, 0);
    return {
      quotationId: q._id,
      vendorId: q.vendorId,
      companyName: vendor.companyName,
      vendorScore: vendor.vendorScore,
      totalCost,
      deliveryDays: q.deliveryTimeline,
      notes: q.notes
    };
  });

  // Sort by cost (lowest first)
  const byCost = [...parsedQuotes].sort((a, b) => a.totalCost - b.totalCost);
  // Sort by delivery (fastest first)
  const byDelivery = [...parsedQuotes].sort((a, b) => a.deliveryDays - a.deliveryDays);

  const bestPrice = byCost[0];
  const bestDelivery = byDelivery[0];

  // Best overall: balanced score (e.g. 50% cost rank, 30% delivery rank, 20% vendor score)
  const scoredQuotes = parsedQuotes.map(q => {
    const costRank = byCost.indexOf(q) + 1; // lower is better
    const deliveryRank = byDelivery.indexOf(q) + 1; // lower is better
    const rankScore = (costRank * 10) + (deliveryRank * 5) - (q.vendorScore * 0.1);
    return { ...q, rankScore };
  });
  const bestOverall = [...scoredQuotes].sort((a, b) => a.rankScore - b.rankScore)[0];

  // Identify risk (high delivery days, or high cost, or low vendor score)
  const riskQuotes = parsedQuotes.filter(q => q.vendorScore < 60 || q.deliveryDays > 25);
  const riskVendor = riskQuotes.length > 0 ? riskQuotes[0] : null;

  const insights = [
    {
      type: 'best_price',
      vendorId: bestPrice.vendorId,
      companyName: bestPrice.companyName,
      text: `${bestPrice.companyName} offers the lowest total bid of ₹${bestPrice.totalCost.toLocaleString()}, saving cost compared to others.`
    },
    {
      type: 'best_delivery',
      vendorId: bestDelivery.vendorId,
      companyName: bestDelivery.companyName,
      text: `${bestDelivery.companyName} promises delivery in ${bestDelivery.deliveryDays} days, which is the fastest available turnaround.`
    },
    {
      type: 'best_overall',
      vendorId: bestOverall.vendorId,
      companyName: bestOverall.companyName,
      text: `Based on balanced factors, ${bestOverall.companyName} is recommended. It offers a total cost of ₹${bestOverall.totalCost.toLocaleString()} with a ${bestOverall.deliveryDays}-day delivery window and solid supplier rating (${bestOverall.vendorScore}/100).`
    }
  ];

  if (riskVendor) {
    insights.push({
      type: 'risk_warning',
      vendorId: riskVendor.vendorId,
      companyName: riskVendor.companyName,
      text: `Potential risk flagged for ${riskVendor.companyName} due to a lower vendor performance rating (${riskVendor.vendorScore}/100) or extended delivery timelines.`
    });
  }

  return {
    insights,
    recommendedId: bestOverall.vendorId
  };
};

export const analyzeQuotations = async (rfq, quotations) => {
  if (!quotations || quotations.length === 0) {
    return { insights: [], recommendedId: null };
  }

  // Map vendor info
  const vendorIds = quotations.map(q => q.vendorId);
  const vendors = await Vendor.find({ _id: { $in: vendorIds } });
  const vendorsMap = {};
  vendors.forEach(v => {
    vendorsMap[v._id.toString()] = v;
  });

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return compareQuotationsFallback(rfq, quotations, vendorsMap);
  }

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
    
    const inputData = {
      rfqTitle: rfq.title,
      rfqDescription: rfq.description,
      quotations: quotations.map(q => {
        const vendor = vendorsMap[q.vendorId.toString()] || { companyName: 'Unknown Vendor', vendorScore: 80 };
        const totalCost = q.pricing.reduce((sum, item) => sum + item.total, 0);
        return {
          quotationId: q._id,
          vendorId: q.vendorId,
          companyName: vendor.companyName,
          vendorScore: vendor.vendorScore,
          totalCost,
          deliveryDays: q.deliveryTimeline,
          notes: q.notes
        };
      })
    };

    const systemInstruction = `
      You are an AI procurement analyst. Analyze the provided RFQ and quotations from multiple vendors.
      Compare them on cost, delivery timeline, vendor score, and notes.
      Generate four insight segments: Best Price, Best Delivery, Best Overall Recommendation, and Potential Risk Warning.
      Format the output as JSON matching this schema, do not include markdown blocks:
      {
        "insights": [
          {
            "type": "best_price" | "best_delivery" | "best_overall" | "risk_warning",
            "vendorId": "String",
            "companyName": "String",
            "text": "Brief 1-2 sentence evaluation why this vendor falls under this category"
          }
        ],
        "recommendedId": "String (the vendorId of the best_overall vendor)"
      }
    `;

    const response = await axios.post(url, {
      contents: [{
        parts: [{
          text: `System instruction: ${systemInstruction}\nInput data: ${JSON.stringify(inputData)}`
        }]
      }],
      generationConfig: {
        responseMimeType: "application/json"
      }
    });

    const resultText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (resultText) {
      return JSON.parse(resultText);
    } else {
      throw new Error('Empty response from Gemini');
    }
  } catch (error) {
    console.error('Gemini quotation comparison failed, falling back:', error.message);
    return compareQuotationsFallback(rfq, quotations, vendorsMap);
  }
};
