import express from 'express';
import { Customer, Order, Interaction } from '../models/index.js';
import { calculateAllChurnRisks, getHighRiskCustomers } from '../services/churnPrediction.service.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

/**
 * GET /api/analytics/dashboard
 * Get dashboard summary statistics
 */
router.get('/dashboard', async (req, res) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);

    // Get customer stats
    const [
      totalCustomers,
      activeCustomers,
      enterpriseCustomers,
      highRiskCustomers
    ] = await Promise.all([
      Customer.countDocuments(),
      Customer.countDocuments({ status: 'active' }),
      Customer.countDocuments({ tier: 'enterprise' }),
      Customer.countDocuments({ churnRiskScore: { $gte: 70 } })
    ]);

    // Get order stats
    const recentOrders = await Order.aggregate([
      { $match: { orderDate: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalRevenue: { $sum: '$totalAmount' },
          avgOrderValue: { $avg: '$totalAmount' }
        }
      }
    ]);

    // Get revenue by tier
    const revenueByTier = await Order.aggregate([
      { $match: { orderDate: { $gte: ninetyDaysAgo } } },
      {
        $lookup: {
          from: 'customers',
          localField: 'customerId',
          foreignField: '_id',
          as: 'customer'
        }
      },
      { $unwind: '$customer' },
      {
        $group: {
          _id: '$customer.tier',
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 }
        }
      },
      { $sort: { revenue: -1 } }
    ]);

    // Get churn risk distribution
    const riskDistribution = await Customer.aggregate([
      {
        $bucket: {
          groupBy: '$churnRiskScore',
          boundaries: [0, 40, 70, 101],
          default: 'Unknown',
          output: {
            count: { $sum: 1 }
          }
        }
      }
    ]);

    res.json({
      success: true,
      stats: {
        customers: {
          total: totalCustomers,
          active: activeCustomers,
          enterprise: enterpriseCustomers,
          highRisk: highRiskCustomers
        },
        orders: {
          last30Days: recentOrders[0]?.count || 0,
          revenue: recentOrders[0]?.totalRevenue || 0,
          avgOrderValue: recentOrders[0]?.avgOrderValue || 0
        },
        revenueByTier,
        riskDistribution
      }
    });

  } catch (error) {
    logger.error('Error fetching dashboard stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard stats',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/churn-risk
 * Get churn risk analysis for all customers
 */
router.get('/churn-risk', async (req, res) => {
  try {
    const results = await calculateAllChurnRisks();
    res.json(results);
  } catch (error) {
    logger.error('Error calculating churn risks:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate churn risks',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/churn-risk/high
 * Get high-risk customers
 */
router.get('/churn-risk/high', async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const customers = await getHighRiskCustomers(parseInt(limit));
    
    res.json({
      success: true,
      count: customers.length,
      customers
    });
  } catch (error) {
    logger.error('Error fetching high-risk customers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch high-risk customers',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/revenue-trends
 * Get revenue trends over time
 */
router.get('/revenue-trends', async (req, res) => {
  try {
    const { period = '12months' } = req.query;
    
    let startDate;
    if (period === '12months') {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 12);
    } else if (period === '6months') {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 6);
    } else {
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 3);
    }

    const trends = await Order.aggregate([
      { $match: { orderDate: { $gte: startDate } } },
      {
        $group: {
          _id: {
            year: { $year: '$orderDate' },
            month: { $month: '$orderDate' }
          },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.json({
      success: true,
      period,
      trends: trends.map(t => ({
        month: `${t._id.year}-${String(t._id.month).padStart(2, '0')}`,
        revenue: t.revenue,
        orders: t.orders,
        avgOrderValue: t.avgOrderValue
      }))
    });

  } catch (error) {
    logger.error('Error fetching revenue trends:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch revenue trends',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/top-customers
 * Get top customers by various metrics
 */
router.get('/top-customers', async (req, res) => {
  try {
    const { metric = 'revenue', limit = 10, period = 'all' } = req.query;

    let matchStage = {};
    if (period !== 'all') {
      const days = parseInt(period) || 365;
      matchStage = {
        orderDate: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
      };
    }

    const topCustomers = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$customerId',
          totalSpent: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 },
          lastOrderDate: { $max: '$orderDate' },
          avgOrderValue: { $avg: '$totalAmount' }
        }
      },
      {
        $lookup: {
          from: 'customers',
          localField: '_id',
          foreignField: '_id',
          as: 'customer'
        }
      },
      { $unwind: '$customer' },
      {
        $project: {
          customerId: '$_id',
          customerName: '$customer.name',
          company: '$customer.company',
          email: '$customer.email',
          tier: '$customer.tier',
          churnRiskScore: '$customer.churnRiskScore',
          totalSpent: 1,
          orderCount: 1,
          lastOrderDate: 1,
          avgOrderValue: 1
        }
      },
      { $sort: { [metric === 'orders' ? 'orderCount' : 'totalSpent']: -1 } },
      { $limit: parseInt(limit) }
    ]);

    res.json({
      success: true,
      metric,
      count: topCustomers.length,
      customers: topCustomers
    });

  } catch (error) {
    logger.error('Error fetching top customers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch top customers',
      error: error.message
    });
  }
});

/**
 * GET /api/analytics/inactive-customers
 * Get customers who haven't ordered in X days
 */
router.get('/inactive-customers', async (req, res) => {
  try {
    const { days = 30, tier, limit = 50 } = req.query;
    const cutoffDate = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);

    // Get customers with their last order date
    const pipeline = [
      {
        $group: {
          _id: '$customerId',
          lastOrderDate: { $max: '$orderDate' },
          totalSpent: { $sum: '$totalAmount' },
          orderCount: { $sum: 1 }
        }
      },
      {
        $match: {
          lastOrderDate: { $lt: cutoffDate }
        }
      },
      {
        $lookup: {
          from: 'customers',
          localField: '_id',
          foreignField: '_id',
          as: 'customer'
        }
      },
      { $unwind: '$customer' },
      {
        $match: tier ? { 'customer.tier': tier } : {}
      },
      {
        $project: {
          _id: '$customer._id',
          customerName: '$customer.name',
          customerEmail: '$customer.email',
          company: '$customer.company',
          tier: '$customer.tier',
          churnRiskScore: '$customer.churnRiskScore',
          lastOrderDate: 1,
          totalSpent: 1,
          orderCount: 1,
          daysSinceOrder: {
            $divide: [
              { $subtract: [new Date(), '$lastOrderDate'] },
              1000 * 60 * 60 * 24
            ]
          }
        }
      },
      { $sort: { totalSpent: -1 } },
      { $limit: parseInt(limit) }
    ];

    const inactiveCustomers = await Order.aggregate(pipeline);

    res.json({
      success: true,
      inactiveDays: days,
      count: inactiveCustomers.length,
      customers: inactiveCustomers
    });

  } catch (error) {
    logger.error('Error fetching inactive customers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch inactive customers',
      error: error.message
    });
  }
});

export default router;
