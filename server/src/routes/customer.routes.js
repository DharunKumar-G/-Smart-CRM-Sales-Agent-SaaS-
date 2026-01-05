import express from 'express';
import { Customer, Order, Interaction } from '../models/index.js';
import { calculateChurnRisk } from '../services/churnPrediction.service.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

/**
 * GET /api/customers
 * Get all customers with optional filtering
 */
router.get('/', async (req, res) => {
  try {
    const { 
      tier, 
      status, 
      industry,
      minRisk,
      maxRisk,
      search,
      limit = 50,
      skip = 0,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const filter = {};
    
    if (tier) filter.tier = tier;
    if (status) filter.status = status;
    if (industry) filter.industry = industry;
    if (minRisk || maxRisk) {
      filter.churnRiskScore = {};
      if (minRisk) filter.churnRiskScore.$gte = parseInt(minRisk);
      if (maxRisk) filter.churnRiskScore.$lte = parseInt(maxRisk);
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const [customers, total] = await Promise.all([
      Customer.find(filter)
        .sort(sortOptions)
        .skip(parseInt(skip))
        .limit(parseInt(limit)),
      Customer.countDocuments(filter)
    ]);

    res.json({
      success: true,
      total,
      count: customers.length,
      customers
    });

  } catch (error) {
    logger.error('Error fetching customers:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customers',
      error: error.message
    });
  }
});

/**
 * GET /api/customers/:id
 * Get customer by ID with full details
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const customer = await Customer.findById(id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    // Get related data
    const [orders, interactions] = await Promise.all([
      Order.find({ customerId: id }).sort({ orderDate: -1 }),
      Interaction.find({ customerId: id }).sort({ scheduledAt: -1 })
    ]);

    // Calculate totals
    const totalSpent = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const lastOrder = orders[0] || null;

    res.json({
      success: true,
      customer: {
        ...customer.toObject(),
        totalSpent,
        orderCount: orders.length,
        lastOrderDate: lastOrder?.orderDate,
        lastOrderAmount: lastOrder?.totalAmount
      },
      orders,
      interactions
    });

  } catch (error) {
    logger.error('Error fetching customer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customer',
      error: error.message
    });
  }
});

/**
 * GET /api/customers/:id/churn-risk
 * Get detailed churn risk analysis for a customer
 */
router.get('/:id/churn-risk', async (req, res) => {
  try {
    const { id } = req.params;
    const riskAnalysis = await calculateChurnRisk(id);

    res.json({
      success: true,
      ...riskAnalysis
    });

  } catch (error) {
    logger.error('Error calculating churn risk:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate churn risk',
      error: error.message
    });
  }
});

/**
 * POST /api/customers
 * Create a new customer
 */
router.post('/', async (req, res) => {
  try {
    const customer = new Customer(req.body);
    await customer.save();

    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      customer
    });

  } catch (error) {
    logger.error('Error creating customer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create customer',
      error: error.message
    });
  }
});

/**
 * PUT /api/customers/:id
 * Update a customer
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const customer = await Customer.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      message: 'Customer updated successfully',
      customer
    });

  } catch (error) {
    logger.error('Error updating customer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update customer',
      error: error.message
    });
  }
});

/**
 * DELETE /api/customers/:id
 * Delete a customer
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const customer = await Customer.findByIdAndDelete(id);
    
    if (!customer) {
      return res.status(404).json({
        success: false,
        message: 'Customer not found'
      });
    }

    res.json({
      success: true,
      message: 'Customer deleted successfully'
    });

  } catch (error) {
    logger.error('Error deleting customer:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete customer',
      error: error.message
    });
  }
});

export default router;
