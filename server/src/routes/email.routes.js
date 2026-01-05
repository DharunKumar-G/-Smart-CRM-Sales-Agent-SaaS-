import express from 'express';
import { 
  generateReEngagementEmails, 
  generateEmailSequence,
  generateBulkEmailSequences 
} from '../services/emailGeneration.service.js';
import { 
  sendEmail, 
  sendBulkEmails, 
  createEmailSequence,
  getActiveSequences,
  getCustomerSequences,
  executeSequenceStep
} from '../services/emailSending.service.js';
import { EmailSequence } from '../models/index.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/emails/generate
 * Generate personalized re-engagement emails for customers
 */
router.post('/generate', async (req, res) => {
  try {
    const { customers } = req.body;

    if (!customers || !Array.isArray(customers) || customers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Customers array is required'
      });
    }

    const emails = await generateReEngagementEmails(customers);

    res.json({
      success: true,
      message: `Generated ${emails.length} email drafts`,
      emails
    });

  } catch (error) {
    logger.error('Error generating emails:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate emails',
      error: error.message
    });
  }
});

/**
 * POST /api/emails/send
 * Send emails via SendGrid
 */
router.post('/send', async (req, res) => {
  try {
    const { emails } = req.body;

    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Emails array is required'
      });
    }

    const results = await sendBulkEmails(emails);
    
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    res.json({
      success: true,
      message: `Sent ${successful} emails, ${failed} failed`,
      results
    });

  } catch (error) {
    logger.error('Error sending emails:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send emails',
      error: error.message
    });
  }
});

/**
 * POST /api/emails/send-single
 * Send a single email
 */
router.post('/send-single', async (req, res) => {
  try {
    const { to, subject, body } = req.body;

    if (!to || !subject || !body) {
      return res.status(400).json({
        success: false,
        message: 'to, subject, and body are required'
      });
    }

    const result = await sendEmail({ to, subject, body });

    res.json({
      success: true,
      message: 'Email sent successfully',
      result
    });

  } catch (error) {
    logger.error('Error sending email:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send email',
      error: error.message
    });
  }
});

/**
 * POST /api/emails/sequence/generate
 * Generate a 3-step email sequence for a customer
 */
router.post('/sequence/generate', async (req, res) => {
  try {
    const { customer } = req.body;

    if (!customer) {
      return res.status(400).json({
        success: false,
        message: 'Customer data is required'
      });
    }

    const sequence = await generateEmailSequence(customer);

    res.json({
      success: true,
      message: 'Email sequence generated',
      sequence
    });

  } catch (error) {
    logger.error('Error generating email sequence:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate email sequence',
      error: error.message
    });
  }
});

/**
 * POST /api/emails/sequence/generate-bulk
 * Generate email sequences for multiple customers
 */
router.post('/sequence/generate-bulk', async (req, res) => {
  try {
    const { customers } = req.body;

    if (!customers || !Array.isArray(customers) || customers.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Customers array is required'
      });
    }

    const sequences = await generateBulkEmailSequences(customers);

    res.json({
      success: true,
      message: `Generated ${sequences.length} email sequences`,
      sequences
    });

  } catch (error) {
    logger.error('Error generating bulk sequences:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate email sequences',
      error: error.message
    });
  }
});

/**
 * POST /api/emails/sequence/save
 * Save an email sequence to the database
 */
router.post('/sequence/save', async (req, res) => {
  try {
    const { sequence } = req.body;

    if (!sequence) {
      return res.status(400).json({
        success: false,
        message: 'Sequence data is required'
      });
    }

    const result = await createEmailSequence(sequence);

    res.json({
      success: true,
      message: 'Email sequence saved',
      sequence: result.sequence
    });

  } catch (error) {
    logger.error('Error saving sequence:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to save email sequence',
      error: error.message
    });
  }
});

/**
 * GET /api/emails/sequences
 * Get all email sequences
 */
router.get('/sequences', async (req, res) => {
  try {
    const { status, customerId, limit = 50 } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (customerId) filter.customerId = customerId;

    const sequences = await EmailSequence.find(filter)
      .populate('customerId', 'name email company')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: sequences.length,
      sequences
    });

  } catch (error) {
    logger.error('Error fetching sequences:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch sequences',
      error: error.message
    });
  }
});

/**
 * GET /api/emails/sequences/:id
 * Get a specific email sequence
 */
router.get('/sequences/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const sequence = await EmailSequence.findById(id)
      .populate('customerId');

    if (!sequence) {
      return res.status(404).json({
        success: false,
        message: 'Sequence not found'
      });
    }

    res.json({
      success: true,
      sequence
    });

  } catch (error) {
    logger.error('Error fetching sequence:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch sequence',
      error: error.message
    });
  }
});

/**
 * POST /api/emails/sequences/:id/execute-step
 * Execute a specific step of an email sequence
 */
router.post('/sequences/:id/execute-step', async (req, res) => {
  try {
    const { id } = req.params;
    const { stepNumber } = req.body;

    if (typeof stepNumber !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'stepNumber is required'
      });
    }

    const result = await executeSequenceStep(id, stepNumber);

    res.json({
      success: true,
      message: `Step ${stepNumber} executed successfully`,
      result
    });

  } catch (error) {
    logger.error('Error executing sequence step:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to execute sequence step',
      error: error.message
    });
  }
});

/**
 * PUT /api/emails/sequences/:id/status
 * Update sequence status (pause, resume, cancel)
 */
router.put('/sequences/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['active', 'paused', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    const sequence = await EmailSequence.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    );

    if (!sequence) {
      return res.status(404).json({
        success: false,
        message: 'Sequence not found'
      });
    }

    res.json({
      success: true,
      message: `Sequence ${status}`,
      sequence
    });

  } catch (error) {
    logger.error('Error updating sequence status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update sequence status',
      error: error.message
    });
  }
});

export default router;
