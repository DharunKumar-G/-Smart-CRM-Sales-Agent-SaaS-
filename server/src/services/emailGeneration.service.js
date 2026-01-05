import OpenAI from 'openai';
import { logger } from '../utils/logger.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Generate personalized re-engagement emails for customers
 * @param {Array} customers - Array of customer objects with order history
 * @returns {Array} - Array of email drafts
 */
export const generateReEngagementEmails = async (customers) => {
  const emailDrafts = [];
  
  for (const customer of customers) {
    try {
      const email = await generateSingleEmail(customer);
      emailDrafts.push({
        customerId: customer._id,
        customerName: customer.customerName || customer.name,
        customerEmail: customer.customerEmail || customer.email,
        company: customer.company,
        ...email
      });
    } catch (error) {
      logger.error(`Failed to generate email for ${customer.customerName}:`, error);
      emailDrafts.push({
        customerId: customer._id,
        customerName: customer.customerName || customer.name,
        customerEmail: customer.customerEmail || customer.email,
        company: customer.company,
        error: 'Failed to generate email'
      });
    }
  }
  
  return emailDrafts;
};

/**
 * Generate a single personalized email
 */
const generateSingleEmail = async (customer) => {
  const systemPrompt = `You are an expert sales email writer. Create personalized, warm, and professional re-engagement emails.

Guidelines:
- Be conversational but professional
- Reference specific data points about the customer
- Keep the email concise (150-200 words)
- Include a clear call-to-action
- Avoid being pushy or overly salesy
- Use the customer's name and company name

Return a JSON object with:
{
  "subject": "Email subject line",
  "body": "Email body text (can include \\n for line breaks)",
  "callToAction": "The main CTA text"
}

IMPORTANT: Return ONLY the JSON object, no markdown code blocks.`;

  const customerContext = `
Customer Information:
- Name: ${customer.customerName || customer.name}
- Company: ${customer.company}
- Industry: ${customer.industry || 'Unknown'}
- Tier: ${customer.tier}
- Total Spent: $${customer.totalSpent?.toLocaleString() || 'Unknown'}
- Last Order Date: ${customer.lastOrderDate ? new Date(customer.lastOrderDate).toLocaleDateString() : 'Unknown'}
- Order Count: ${customer.orderCount || 'Unknown'}
- Last Products Purchased: ${customer.lastProducts || 'Various products'}
- Days Since Last Order: ${customer.daysSinceOrder || 'Unknown'}
- Churn Risk Score: ${customer.churnRiskScore || 'Unknown'}/100

Create a personalized re-engagement email to bring this customer back.`;

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: customerContext }
    ],
    temperature: 0.7,
    max_tokens: 500
  });

  const content = response.choices[0].message.content.trim();
  const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
  return JSON.parse(cleanContent);
};

/**
 * Generate a 3-step email sequence for sales automation
 * @param {Object} customer - Customer object with history
 * @returns {Array} - Array of 3 email steps
 */
export const generateEmailSequence = async (customer) => {
  const systemPrompt = `You are an expert sales sequence strategist. Create a 3-step email sequence for re-engaging a customer.

Sequence Structure:
1. Day 1 - Check-in: Friendly, value-focused check-in. Reference their history.
2. Day 7 - New Feature/Value Update: Share something new that would benefit them.
3. Day 14 - Special Discount Offer: Create urgency with a limited-time offer.

Guidelines:
- Make each email feel connected but able to stand alone
- Increase urgency progressively
- Reference specific customer data
- Keep each email 100-150 words
- Clear CTAs in each email

Return a JSON array:
[
  {
    "stepNumber": 1,
    "dayOffset": 0,
    "subject": "...",
    "body": "...",
    "callToAction": "..."
  },
  {
    "stepNumber": 2,
    "dayOffset": 7,
    "subject": "...",
    "body": "...",
    "callToAction": "..."
  },
  {
    "stepNumber": 3,
    "dayOffset": 14,
    "subject": "...",
    "body": "...",
    "callToAction": "..."
  }
]

IMPORTANT: Return ONLY the JSON array, no markdown code blocks.`;

  const customerContext = `
Customer Information:
- Name: ${customer.customerName || customer.name}
- Company: ${customer.company}
- Industry: ${customer.industry || 'Unknown'}
- Tier: ${customer.tier}
- Total Spent: $${customer.totalSpent?.toLocaleString() || 'Unknown'}
- Last Order Date: ${customer.lastOrderDate ? new Date(customer.lastOrderDate).toLocaleDateString() : 'Unknown'}
- Products Previously Purchased: ${customer.lastProducts || 'Cloud solutions'}
- Days Since Last Order: ${customer.daysSinceOrder || 'Many'}

Create a compelling 3-step email sequence to re-engage this valuable customer.`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: customerContext }
      ],
      temperature: 0.7,
      max_tokens: 1500
    });

    const content = response.choices[0].message.content.trim();
    const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const sequence = JSON.parse(cleanContent);

    return {
      success: true,
      customerId: customer._id,
      customerName: customer.customerName || customer.name,
      customerEmail: customer.customerEmail || customer.email,
      company: customer.company,
      sequenceName: `Re-engagement: ${customer.company}`,
      steps: sequence.map(step => ({
        ...step,
        status: 'pending'
      }))
    };

  } catch (error) {
    logger.error(`Failed to generate email sequence for ${customer.customerName}:`, error);
    throw error;
  }
};

/**
 * Generate email sequences for multiple customers
 */
export const generateBulkEmailSequences = async (customers) => {
  const sequences = [];
  
  for (const customer of customers) {
    try {
      const sequence = await generateEmailSequence(customer);
      sequences.push(sequence);
    } catch (error) {
      sequences.push({
        success: false,
        customerId: customer._id,
        customerName: customer.customerName || customer.name,
        error: error.message
      });
    }
  }
  
  return sequences;
};

export default {
  generateReEngagementEmails,
  generateEmailSequence,
  generateBulkEmailSequences
};
