import sgMail from '@sendgrid/mail';
import { logger } from '../utils/logger.js';
import { EmailSequence } from '../models/index.js';

// Initialize SendGrid
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

/**
 * Send a single email via SendGrid
 */
export const sendEmail = async ({ to, subject, body, from = null }) => {
  const fromEmail = from || {
    email: process.env.SENDGRID_FROM_EMAIL || 'sales@example.com',
    name: process.env.SENDGRID_FROM_NAME || 'Sales Team'
  };

  const msg = {
    to,
    from: fromEmail,
    subject,
    text: body,
    html: body.replace(/\n/g, '<br>')
  };

  try {
    await sgMail.send(msg);
    logger.info(`Email sent to ${to}: ${subject}`);
    return { success: true, to, subject };
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
    throw error;
  }
};

/**
 * Send multiple emails
 */
export const sendBulkEmails = async (emails) => {
  const results = [];
  
  for (const email of emails) {
    try {
      const result = await sendEmail({
        to: email.customerEmail,
        subject: email.subject,
        body: email.body
      });
      results.push({
        ...result,
        customerId: email.customerId,
        customerName: email.customerName
      });
    } catch (error) {
      results.push({
        success: false,
        customerId: email.customerId,
        customerName: email.customerName,
        customerEmail: email.customerEmail,
        error: error.message
      });
    }
  }
  
  return results;
};

/**
 * Create and save an email sequence to the database
 */
export const createEmailSequence = async (sequenceData) => {
  try {
    const sequence = new EmailSequence({
      customerId: sequenceData.customerId,
      sequenceName: sequenceData.sequenceName,
      status: 'active',
      steps: sequenceData.steps.map(step => ({
        stepNumber: step.stepNumber,
        dayOffset: step.dayOffset,
        subject: step.subject,
        body: step.body,
        status: 'pending'
      })),
      startedAt: new Date()
    });

    await sequence.save();
    logger.info(`Email sequence created for customer ${sequenceData.customerId}`);
    
    return { success: true, sequence };
  } catch (error) {
    logger.error('Failed to create email sequence:', error);
    throw error;
  }
};

/**
 * Execute a single step of an email sequence
 */
export const executeSequenceStep = async (sequenceId, stepNumber) => {
  try {
    const sequence = await EmailSequence.findById(sequenceId).populate('customerId');
    
    if (!sequence) {
      throw new Error('Sequence not found');
    }
    
    const step = sequence.steps.find(s => s.stepNumber === stepNumber);
    
    if (!step) {
      throw new Error('Step not found');
    }
    
    if (step.status !== 'pending') {
      throw new Error('Step already processed');
    }
    
    // Send the email
    await sendEmail({
      to: sequence.customerId.email,
      subject: step.subject,
      body: step.body
    });
    
    // Update step status
    step.status = 'sent';
    step.sentAt = new Date();
    await sequence.save();
    
    // Check if all steps are completed
    const allCompleted = sequence.steps.every(s => s.status === 'sent');
    if (allCompleted) {
      sequence.status = 'completed';
      sequence.completedAt = new Date();
      await sequence.save();
    }
    
    return { success: true, step };
  } catch (error) {
    logger.error(`Failed to execute sequence step:`, error);
    throw error;
  }
};

/**
 * Get all active sequences for processing
 */
export const getActiveSequences = async () => {
  try {
    const sequences = await EmailSequence.find({ status: 'active' })
      .populate('customerId')
      .sort({ startedAt: -1 });
    return sequences;
  } catch (error) {
    logger.error('Failed to get active sequences:', error);
    throw error;
  }
};

/**
 * Get sequence status for a customer
 */
export const getCustomerSequences = async (customerId) => {
  try {
    const sequences = await EmailSequence.find({ customerId })
      .sort({ createdAt: -1 });
    return sequences;
  } catch (error) {
    logger.error('Failed to get customer sequences:', error);
    throw error;
  }
};

export default {
  sendEmail,
  sendBulkEmails,
  createEmailSequence,
  executeSequenceStep,
  getActiveSequences,
  getCustomerSequences
};
