import { Customer, Order, Interaction } from '../models/index.js';
import { logger } from '../utils/logger.js';

/**
 * Calculate churn risk score for a customer based on multiple factors
 * @param {string} customerId - Customer ID
 * @returns {Object} - Risk score and factors
 */
export const calculateChurnRisk = async (customerId) => {
  try {
    const customer = await Customer.findById(customerId);
    if (!customer) {
      throw new Error('Customer not found');
    }

    // Get order history
    const orders = await Order.find({ customerId }).sort({ orderDate: -1 });
    
    // Get interaction history
    const interactions = await Interaction.find({ customerId }).sort({ scheduledAt: -1 });

    // Calculate factors
    const factors = [];
    let riskScore = 50; // Base score

    // Factor 1: Days since last order (0-30 points)
    const lastOrder = orders[0];
    const daysSinceOrder = lastOrder 
      ? Math.floor((Date.now() - new Date(lastOrder.orderDate)) / (1000 * 60 * 60 * 24))
      : 365;
    
    if (daysSinceOrder > 90) {
      riskScore += 25;
      factors.push({ factor: 'No orders in 90+ days', impact: 'high', points: 25 });
    } else if (daysSinceOrder > 60) {
      riskScore += 15;
      factors.push({ factor: 'No orders in 60-90 days', impact: 'medium', points: 15 });
    } else if (daysSinceOrder > 30) {
      riskScore += 8;
      factors.push({ factor: 'No orders in 30-60 days', impact: 'low', points: 8 });
    } else {
      riskScore -= 10;
      factors.push({ factor: 'Recent order activity', impact: 'positive', points: -10 });
    }

    // Factor 2: Days since last contact (0-20 points)
    const lastContact = customer.lastContactDate;
    const daysSinceContact = lastContact
      ? Math.floor((Date.now() - new Date(lastContact)) / (1000 * 60 * 60 * 24))
      : 180;
    
    if (daysSinceContact > 60) {
      riskScore += 15;
      factors.push({ factor: 'No contact in 60+ days', impact: 'high', points: 15 });
    } else if (daysSinceContact > 30) {
      riskScore += 8;
      factors.push({ factor: 'No contact in 30-60 days', impact: 'medium', points: 8 });
    } else {
      riskScore -= 5;
      factors.push({ factor: 'Recent contact', impact: 'positive', points: -5 });
    }

    // Factor 3: Order frequency trend (0-15 points)
    if (orders.length >= 3) {
      const recentOrders = orders.slice(0, Math.min(5, orders.length));
      const orderDates = recentOrders.map(o => new Date(o.orderDate).getTime());
      const intervals = [];
      for (let i = 0; i < orderDates.length - 1; i++) {
        intervals.push((orderDates[i] - orderDates[i + 1]) / (1000 * 60 * 60 * 24));
      }
      
      // Check if intervals are increasing (slowing down)
      if (intervals.length >= 2 && intervals[0] > intervals[intervals.length - 1] * 1.5) {
        riskScore += 12;
        factors.push({ factor: 'Decreasing order frequency', impact: 'high', points: 12 });
      }
    }

    // Factor 4: Total spend trend (0-15 points)
    if (orders.length >= 2) {
      const recentTotal = orders.slice(0, Math.floor(orders.length / 2))
        .reduce((sum, o) => sum + o.totalAmount, 0);
      const olderTotal = orders.slice(Math.floor(orders.length / 2))
        .reduce((sum, o) => sum + o.totalAmount, 0);
      
      if (recentTotal < olderTotal * 0.5) {
        riskScore += 12;
        factors.push({ factor: 'Significant spend decrease', impact: 'high', points: 12 });
      } else if (recentTotal < olderTotal * 0.8) {
        riskScore += 6;
        factors.push({ factor: 'Moderate spend decrease', impact: 'medium', points: 6 });
      }
    }

    // Factor 5: Negative interactions (0-15 points)
    const recentInteractions = interactions.filter(i => {
      const age = (Date.now() - new Date(i.scheduledAt)) / (1000 * 60 * 60 * 24);
      return age <= 90;
    });
    
    const negativeCount = recentInteractions.filter(i => i.outcome === 'negative').length;
    if (negativeCount >= 2) {
      riskScore += 15;
      factors.push({ factor: 'Multiple negative interactions', impact: 'high', points: 15 });
    } else if (negativeCount === 1) {
      riskScore += 8;
      factors.push({ factor: 'Recent negative interaction', impact: 'medium', points: 8 });
    }

    // Factor 6: Customer tier adjustment
    if (customer.tier === 'enterprise') {
      riskScore -= 10;
      factors.push({ factor: 'Enterprise tier (loyal)', impact: 'positive', points: -10 });
    } else if (customer.tier === 'startup') {
      riskScore += 5;
      factors.push({ factor: 'Startup tier (higher volatility)', impact: 'low', points: 5 });
    }

    // Clamp score between 1-100
    riskScore = Math.max(1, Math.min(100, Math.round(riskScore)));

    // Determine risk level
    let riskLevel;
    if (riskScore >= 70) {
      riskLevel = 'high';
    } else if (riskScore >= 40) {
      riskLevel = 'medium';
    } else {
      riskLevel = 'low';
    }

    // Update customer's churn risk score
    await Customer.findByIdAndUpdate(customerId, { churnRiskScore: riskScore });

    return {
      customerId,
      customerName: customer.name,
      company: customer.company,
      riskScore,
      riskLevel,
      factors,
      metrics: {
        daysSinceOrder,
        daysSinceContact,
        totalOrders: orders.length,
        totalSpent: orders.reduce((sum, o) => sum + o.totalAmount, 0),
        recentInteractions: recentInteractions.length
      }
    };

  } catch (error) {
    logger.error('Error calculating churn risk:', error);
    throw error;
  }
};

/**
 * Calculate churn risk for all customers
 */
export const calculateAllChurnRisks = async () => {
  try {
    const customers = await Customer.find({ status: { $ne: 'churned' } });
    const results = [];

    for (const customer of customers) {
      try {
        const risk = await calculateChurnRisk(customer._id);
        results.push(risk);
      } catch (error) {
        logger.error(`Failed to calculate risk for ${customer._id}:`, error);
      }
    }

    // Sort by risk score descending
    results.sort((a, b) => b.riskScore - a.riskScore);

    return {
      success: true,
      totalCustomers: results.length,
      highRisk: results.filter(r => r.riskLevel === 'high').length,
      mediumRisk: results.filter(r => r.riskLevel === 'medium').length,
      lowRisk: results.filter(r => r.riskLevel === 'low').length,
      customers: results
    };

  } catch (error) {
    logger.error('Error calculating all churn risks:', error);
    throw error;
  }
};

/**
 * Get high-risk customers
 */
export const getHighRiskCustomers = async (limit = 10) => {
  try {
    const customers = await Customer.find({
      status: { $ne: 'churned' },
      churnRiskScore: { $gte: 70 }
    })
    .sort({ churnRiskScore: -1 })
    .limit(limit);

    const results = [];
    for (const customer of customers) {
      const risk = await calculateChurnRisk(customer._id);
      results.push(risk);
    }

    return results;
  } catch (error) {
    logger.error('Error getting high-risk customers:', error);
    throw error;
  }
};

export default {
  calculateChurnRisk,
  calculateAllChurnRisks,
  getHighRiskCustomers
};
