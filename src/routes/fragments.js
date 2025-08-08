const express = require('express');
const mime = require('mime-types');
const { authenticate, getCurrentUser } = require('../middleware/auth');
const { sendSuccessResponse, sendErrorResponse } = require('../utils/response');
const { convertFragment, isConversionSupported } = require('../services/conversionService');
const Fragment = require('../models/fragment');
const logger = require('../utils/logger');

const router = express.Router();

// Apply authentication to all fragment routes
router.use(authenticate);

/**
 * GET /v1/fragments - Get all fragments for the current user
 * ?expand=1 to get full fragment objects instead of just IDs
 */
router.get('/', async (req, res) => {
  try {
    const userId = getCurrentUser(req);
    const expand = req.query.expand === '1' || req.query.expand === 'true';
    
    const fragments = await Fragment.byUser(userId, expand);
    
    sendSuccessResponse(res, { fragments });
  } catch (error) {
    logger.error('Error getting fragments:', error);
    sendErrorResponse(res, 500, 'Failed to retrieve fragments');
  }
});

/**
 * POST /v1/fragments - Create a new fragment
 */
router.post('/', async (req, res) => {
  try {
    const userId = getCurrentUser(req);
    const contentType = req.get('Content-Type');
    
    if (!contentType) {
      return sendErrorResponse(res, 400, 'Content-Type header is required');
    }

    if (!Fragment.isSupportedType(contentType)) {
      return sendErrorResponse(res, 415, `Unsupported Media Type: ${contentType}`);
    }

    // Get the raw data
    let data;
    if (Buffer.isBuffer(req.body)) {
      data = req.body;
    } else if (typeof req.body === 'string') {
      data = Buffer.from(req.body, 'utf8');
    } else if (typeof req.body === 'object') {
      data = Buffer.from(JSON.stringify(req.body), 'utf8');
    } else {
      return sendErrorResponse(res, 400, 'Invalid request body');
    }

    // Create new fragment
    const fragment = new Fragment({
      ownerId: userId,
      type: contentType,
      size: data.length
    });

    // Save fragment data and metadata
    await fragment.setData(data);
    
    const location = `${req.protocol}://${req.get('Host')}/v1/fragments/${fragment.id}`;
    
    logger.info(`Fragment ${fragment.id} created for user ${userId}`);
    
    res.status(201)
       .set('Location', location)
       .json({
         status: 'ok',
         fragment: {
           id: fragment.id,
           ownerId: fragment.ownerId,
           created: fragment.created,
           updated: fragment.updated,
           type: fragment.type,
           size: fragment.size
         }
       });
       
  } catch (error) {
    logger.error('Error creating fragment:', error);
    sendErrorResponse(res, 500, 'Failed to create fragment');
  }
});

/**
 * GET /v1/fragments/:id - Get fragment metadata by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const userId = getCurrentUser(req);
    const fragmentId = req.params.id.split('.')[0]; // Remove extension if present
    
    const fragment = await Fragment.byId(userId, fragmentId);
    
    sendSuccessResponse(res, {
      fragment: {
        id: fragment.id,
        ownerId: fragment.ownerId,
        created: fragment.created,
        updated: fragment.updated,
        type: fragment.type,
        size: fragment.size
      }
    });
    
  } catch (error) {
    logger.error('Error getting fragment:', error);
    if (error.message.includes('not found')) {
      sendErrorResponse(res, 404, 'Fragment not found');
    } else {
      sendErrorResponse(res, 500, 'Failed to retrieve fragment');
    }
  }
});

/**
 * GET /v1/fragments/:id/data - Get fragment data by ID
 * Supports format conversion via file extension (e.g., /fragments/123/data.txt)
 */
router.get('/:id/data*', async (req, res) => {
  try {
    const userId = getCurrentUser(req);
    let fragmentId = req.params.id;
    let requestedFormat = null;
    
    // Check if there's a format extension in the URL
    const fullPath = req.params[0]; // This captures everything after /data
    if (fullPath) {
      const extension = fullPath.substring(1); // Remove the leading dot
      requestedFormat = mime.lookup(extension);
    }
    
    const fragment = await Fragment.byId(userId, fragmentId);
    let data = await fragment.getData();
    
    // Handle format conversion if requested
    if (requestedFormat && requestedFormat !== fragment.mimeType) {
      if (!isConversionSupported(fragment.type, requestedFormat)) {
        return sendErrorResponse(res, 415, `Cannot convert from ${fragment.type} to ${requestedFormat}`);
      }
      
      try {
        data = await convertFragment(data, fragment.type, requestedFormat);
        res.set('Content-Type', requestedFormat);
      } catch (conversionError) {
        logger.error('Conversion error:', conversionError);
        return sendErrorResponse(res, 500, 'Format conversion failed');
      }
    } else {
      res.set('Content-Type', fragment.type);
    }
    
    res.status(200).send(data);
    
  } catch (error) {
    logger.error('Error getting fragment data:', error);
    if (error.message.includes('not found')) {
      sendErrorResponse(res, 404, 'Fragment not found');
    } else {
      sendErrorResponse(res, 500, 'Failed to retrieve fragment data');
    }
  }
});

/**
 * PUT /v1/fragments/:id - Update an existing fragment
 */
router.put('/:id', async (req, res) => {
  try {
    const userId = getCurrentUser(req);
    const fragmentId = req.params.id;
    const contentType = req.get('Content-Type');
    
    if (!contentType) {
      return sendErrorResponse(res, 400, 'Content-Type header is required');
    }

    // Get the existing fragment
    const fragment = await Fragment.byId(userId, fragmentId);
    
    // Check if the content type matches
    if (fragment.type !== contentType) {
      return sendErrorResponse(res, 400, 'Content-Type must match the existing fragment type');
    }

    // Get the raw data
    let data;
    if (Buffer.isBuffer(req.body)) {
      data = req.body;
    } else if (typeof req.body === 'string') {
      data = Buffer.from(req.body, 'utf8');
    } else if (typeof req.body === 'object') {
      data = Buffer.from(JSON.stringify(req.body), 'utf8');
    } else {
      return sendErrorResponse(res, 400, 'Invalid request body');
    }

    // Update fragment data
    await fragment.setData(data);
    
    logger.info(`Fragment ${fragmentId} updated for user ${userId}`);
    
    sendSuccessResponse(res, {
      fragment: {
        id: fragment.id,
        ownerId: fragment.ownerId,
        created: fragment.created,
        updated: fragment.updated,
        type: fragment.type,
        size: fragment.size
      }
    });
    
  } catch (error) {
    logger.error('Error updating fragment:', error);
    if (error.message.includes('not found')) {
      sendErrorResponse(res, 404, 'Fragment not found');
    } else {
      sendErrorResponse(res, 500, 'Failed to update fragment');
    }
  }
});

/**
 * DELETE /v1/fragments/:id - Delete a fragment
 */
router.delete('/:id', async (req, res) => {
  try {
    const userId = getCurrentUser(req);
    const fragmentId = req.params.id;
    
    // Check if fragment exists first
    await Fragment.byId(userId, fragmentId);
    
    // Delete the fragment
    await Fragment.delete(userId, fragmentId);
    
    logger.info(`Fragment ${fragmentId} deleted for user ${userId}`);
    
    res.status(200).json({ status: 'ok' });
    
  } catch (error) {
    logger.error('Error deleting fragment:', error);
    if (error.message.includes('not found')) {
      sendErrorResponse(res, 404, 'Fragment not found');
    } else {
      sendErrorResponse(res, 500, 'Failed to delete fragment');
    }
  }
});

module.exports = router;
