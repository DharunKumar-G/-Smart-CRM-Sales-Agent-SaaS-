import OpenAI from 'openai';
import { getSchemaContext } from '../config/database.js';
import { logger } from '../utils/logger.js';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Converts natural language query to MongoDB aggregation pipeline
 * @param {string} naturalLanguageQuery - The user's question in plain English
 * @returns {Object} - The generated MongoDB aggregation pipeline and metadata
 */
export const convertNLToQuery = async (naturalLanguageQuery) => {
  const schemaContext = getSchemaContext();
  
  const systemPrompt = `You are an expert MongoDB query generator. Your task is to convert natural language queries into valid MongoDB aggregation pipelines.

## Database Schema:
${schemaContext}

## Important Guidelines:
1. Always return a valid JSON object with the following structure:
{
  "collection": "customers" | "orders" | "interactions" | "emailSequences",
  "pipeline": [...], // MongoDB aggregation pipeline stages
  "explanation": "Brief explanation of what the query does"
}

2. Use $lookup to join collections when needed:
   - To get customer info with orders: lookup from "orders" to "customers" using customerId
   - To get orders with customer info: lookup from "customers" using customerId

3. Common patterns:
   - For "top N" queries: Use $sort and $limit
   - For date ranges: Use $match with $gte, $lte on date fields
   - For "last N days": Calculate date as new Date(Date.now() - N * 24 * 60 * 60 * 1000)
   - For aggregations: Use $group with $sum, $avg, $count
   - For "spent over X": Group orders by customerId and use $sum on totalAmount

4. Always include relevant fields in $project stage for display
5. Handle enterprise/mid-market/small-business/startup tier filtering
6. Current date for reference: ${new Date().toISOString()}

## Examples:

Query: "Show me the top 5 enterprise clients who spent over $5,000 last year but haven't placed an order in the last 30 days"

Response:
{
  "collection": "orders",
  "pipeline": [
    {
      "$match": {
        "orderDate": {
          "$gte": {"$date": "${new Date(new Date().getFullYear() - 1, 0, 1).toISOString()}"},
          "$lt": {"$date": "${new Date(new Date().getFullYear(), 0, 1).toISOString()}"}
        }
      }
    },
    {
      "$group": {
        "_id": "$customerId",
        "totalSpent": { "$sum": "$totalAmount" },
        "lastOrderDate": { "$max": "$orderDate" },
        "orderCount": { "$sum": 1 }
      }
    },
    {
      "$match": {
        "totalSpent": { "$gte": 5000 }
      }
    },
    {
      "$lookup": {
        "from": "customers",
        "localField": "_id",
        "foreignField": "_id",
        "as": "customer"
      }
    },
    { "$unwind": "$customer" },
    {
      "$match": {
        "customer.tier": "enterprise"
      }
    },
    {
      "$match": {
        "lastOrderDate": {
          "$lt": {"$date": "${new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()}"}
        }
      }
    },
    { "$sort": { "totalSpent": -1 } },
    { "$limit": 5 },
    {
      "$project": {
        "_id": 1,
        "customerName": "$customer.name",
        "customerEmail": "$customer.email",
        "company": "$customer.company",
        "tier": "$customer.tier",
        "totalSpent": 1,
        "lastOrderDate": 1,
        "orderCount": 1,
        "churnRiskScore": "$customer.churnRiskScore"
      }
    }
  ],
  "explanation": "Finds enterprise customers who spent over $5,000 last year but haven't ordered in 30 days, sorted by spending"
}

IMPORTANT: Return ONLY the JSON object, no markdown code blocks or additional text.`;

  try {
    logger.info(`Processing NL query: "${naturalLanguageQuery}"`);
    
    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: naturalLanguageQuery }
      ],
      temperature: 0.1,
      max_tokens: 2000
    });

    const content = response.choices[0].message.content.trim();
    
    // Parse the response - handle potential markdown code blocks
    let parsed;
    try {
      // Remove markdown code blocks if present
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      parsed = JSON.parse(cleanContent);
    } catch (parseError) {
      logger.error('Failed to parse AI response:', content);
      throw new Error('Failed to parse AI-generated query');
    }

    // Process the pipeline to convert date strings to actual Date objects
    const processedPipeline = processDateStrings(parsed.pipeline);

    return {
      success: true,
      collection: parsed.collection,
      pipeline: processedPipeline,
      explanation: parsed.explanation,
      originalQuery: naturalLanguageQuery
    };

  } catch (error) {
    logger.error('NL to Query conversion error:', error);
    throw error;
  }
};

/**
 * Recursively process pipeline to convert date strings to Date objects
 */
const processDateStrings = (obj) => {
  if (obj === null || obj === undefined) return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(item => processDateStrings(item));
  }
  
  if (typeof obj === 'object') {
    // Check if it's a date object format
    if (obj.$date) {
      return new Date(obj.$date);
    }
    
    const processed = {};
    for (const [key, value] of Object.entries(obj)) {
      processed[key] = processDateStrings(value);
    }
    return processed;
  }
  
  // Check if string looks like an ISO date
  if (typeof obj === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(obj)) {
    return new Date(obj);
  }
  
  return obj;
};

/**
 * Validate that a generated pipeline is safe to execute
 */
export const validatePipeline = (pipeline) => {
  const dangerousOperators = ['$out', '$merge', '$delete', '$remove'];
  
  const checkForDangerous = (obj) => {
    if (typeof obj !== 'object' || obj === null) return false;
    
    for (const key of Object.keys(obj)) {
      if (dangerousOperators.includes(key)) {
        return true;
      }
      if (checkForDangerous(obj[key])) {
        return true;
      }
    }
    return false;
  };
  
  for (const stage of pipeline) {
    if (checkForDangerous(stage)) {
      return { valid: false, reason: 'Pipeline contains dangerous operators' };
    }
  }
  
  return { valid: true };
};

export default {
  convertNLToQuery,
  validatePipeline
};
