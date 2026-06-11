import axios from 'axios';

export const detectProcurementAnomalies = async (quotation, rfq) => {
  const itemEstimates = {};
  
  // Create estimates map from RFQ descriptions (simulate standard price rules)
  rfq.items.forEach(item => {
    itemEstimates[item.itemDescription.toLowerCase()] = {
      quantity: item.quantity,
      estimatedUnitPrice: 5000 // default dummy estimate for anomaly base
    };
  });

  const bids = quotation.pricing.map(item => {
    const desc = item.itemDescription.toLowerCase();
    const est = itemEstimates[desc] || { estimatedUnitPrice: 5000 };
    return {
      description: item.itemDescription,
      price: item.pricePerUnit,
      estimatedPrice: est.estimatedUnitPrice,
      deviation: est.estimatedUnitPrice > 0 ? ((item.pricePerUnit - est.estimatedUnitPrice) / est.estimatedUnitPrice) * 100 : 0
    };
  });

  const localChecks = bids.map(bid => {
    let flag = false;
    let reason = 'Normal pricing';
    
    // If quote unit price is 50% or more above estimate, flag it
    if (bid.deviation >= 50) {
      flag = true;
      reason = `Unit price of ₹${bid.price.toLocaleString()} is ${Math.round(bid.deviation)}% above standard estimation (₹${bid.estimatedPrice.toLocaleString()}).`;
    }

    return {
      itemDescription: bid.description,
      pricePerUnit: bid.price,
      estimatedPrice: bid.estimatedPrice,
      deviationPercentage: Math.round(bid.deviation),
      isAnomaly: flag,
      reason
    };
  });

  const isAnyAnomaly = localChecks.some(c => c.isAnomaly);

  const fastapiUrl = process.env.FASTAPI_URL || 'http://localhost:8000';
  
  try {
    const response = await axios.post(`${fastapiUrl}/api/ai/detect-anomalies`, {
      bids: bids.map(b => ({ price: b.price, estimate: b.estimatedPrice }))
    }, { timeout: 2000 });

    if (response.data && response.data.anomalies) {
      // Merge FastAPI anomaly evaluations back into local item lists
      const fastapiResults = response.data.anomalies;
      const mergedChecks = localChecks.map((item, idx) => {
        const fa = fastapiResults[idx] || { is_anomaly: false, score: 0 };
        return {
          ...item,
          isAnomaly: fa.is_anomaly,
          anomalyScore: fa.score,
          reason: fa.is_anomaly ? `FastAPI ML Flag: Price exceeds statistical threshold.` : item.reason
        };
      });
      return {
        isAnomaly: mergedChecks.some(c => c.isAnomaly),
        items: mergedChecks
      };
    }
  } catch (error) {
    console.log('FastAPI anomaly detector offline, using local rule checks.');
  }

  return {
    isAnomaly: isAnyAnomaly,
    items: localChecks
  };
};
