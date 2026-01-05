import express from 'express';
import mongoose from 'mongoose';
import { convertNLToQuery, validatePipeline } from '../services/nlToQuery.service.js';
import { logger } from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/query/natural-language
 * Convert natural language to MongoDB query and execute
 */
router.post('/natural-language', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Query is required and must be a string'
      });
    }

    // Convert NL to MongoDB query
    const result = await convertNLToQuery(query);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: 'Failed to convert query',
        error: result.error
      });
    }

    // Validate the pipeline
    const validation = validatePipeline(result.pipeline);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: 'Generated query failed validation',
        reason: validation.reason
      });
    }

    // Execute the query
    const collection = mongoose.connection.collection(result.collection);
    const data = await collection.aggregate(result.pipeline).toArray();

    // Return results
    res.json({
      success: true,
      query: result.originalQuery,
      collection: result.collection,
      explanation: result.explanation,
      pipeline: result.pipeline,
      resultCount: data.length,
      data
    });

  } catch (error) {
    logger.error('Query execution error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to execute query',
      error: error.message
    });
  }
});

/**
 * POST /api/query/preview
 * Convert NL to query without executing (preview mode)
 */
router.post('/preview', async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Query is required and must be a string'
      });
    }

    const result = await convertNLToQuery(query);

    res.json({
      success: true,
      query: result.originalQuery,
      collection: result.collection,
      explanation: result.explanation,
      pipeline: result.pipeline
    });

  } catch (error) {
    logger.error('Query preview error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate query preview',
      error: error.message
    });
  }
});

/**
 * POST /api/query/execute-raw
 * Execute a raw MongoDB aggregation pipeline (advanced users)
 */
router.post('/execute-raw', async (req, res) => {
  try {
    const { collection, pipeline } = req.body;

    if (!collection || !pipeline) {
      return res.status(400).json({
        success: false,
        message: 'Collection and pipeline are required'
      });
    }

    // Validate the pipeline
    const validation = validatePipeline(pipeline);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: 'Pipeline validation failed',
        reason: validation.reason
      });
    }

    // Execute the query
    const coll = mongoose.connection.collection(collection);
    const data = await coll.aggregate(pipeline).toArray();

    res.json({
      success: true,
      collection,
      resultCount: data.length,
      data
    });

  } catch (error) {
    logger.error('Raw query execution error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to execute raw query',
      error: error.message
    });
  }
});

export default router;
