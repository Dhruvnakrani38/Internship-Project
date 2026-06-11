import Vendor from '../../models/Vendor.js';

// Get AI recommendation details for a list of vendors matching a category
export const getAIRecommendations = async (category) => {
  try {
    const vendors = await Vendor.find({ category, status: 'active' });

    const recommendations = vendors.map(vendor => {
      const { deliveryScore, costScore, qualityScore, riskScore, riskFactors } = vendor;

      // Composite Score = 40% Delivery + 30% Cost + 20% Quality + 10% Risk (where lower risk is better, so (100 - riskScore))
      const calculatedScore = Math.round(
        (deliveryScore * 0.40) +
        (costScore * 0.30) +
        (qualityScore * 0.20) +
        ((100 - riskScore) * 0.10)
      );

      // Evaluate Risk Levels and Explanation
      let riskLevel = 'Low';
      const reasons = [];

      if (riskScore >= 70 || riskFactors.lateDeliveries > 3 || riskFactors.complaintCount > 2) {
        riskLevel = 'High';
      } else if (riskScore >= 35 || riskFactors.lateDeliveries >= 1 || riskFactors.overdueInvoices >= 1) {
        riskLevel = 'Medium';
      }

      if (riskFactors.lateDeliveries > 0) {
        reasons.push(`${riskFactors.lateDeliveries} late deliver${riskFactors.lateDeliveries === 1 ? 'y' : 'ies'}`);
      }
      if (riskFactors.rejectedQuotations > 0) {
        reasons.push(`${riskFactors.rejectedQuotations} rejected quotation${riskFactors.rejectedQuotations === 1 ? '' : 's'}`);
      }
      if (riskFactors.overdueInvoices > 0) {
        reasons.push(`${riskFactors.overdueInvoices} overdue invoice${riskFactors.overdueInvoices === 1 ? '' : 's'}`);
      }
      if (riskFactors.complaintCount > 0) {
        reasons.push(`${riskFactors.complaintCount} customer complaint${riskFactors.complaintCount === 1 ? '' : 's'}`);
      }

      if (reasons.length === 0) {
        reasons.push('Excellent operational track record');
      }

      return {
        vendorId: vendor._id,
        companyName: vendor.companyName,
        category: vendor.category,
        gstNumber: vendor.gstNumber,
        contactName: vendor.contactName,
        phone: vendor.phone,
        email: vendor.email,
        address: vendor.address,
        compositeScore: calculatedScore,
        scores: {
          delivery: deliveryScore,
          cost: costScore,
          quality: qualityScore,
          risk: riskScore
        },
        riskLevel,
        riskExplanation: reasons,
        isRecommended: calculatedScore >= 80 && riskLevel !== 'High'
      };
    });

    // Sort by composite score descending
    return recommendations.sort((a, b) => b.compositeScore - a.compositeScore);
  } catch (error) {
    console.error('Error in vendor recommendation service:', error);
    throw error;
  }
};
