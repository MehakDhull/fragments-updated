const { sendErrorResponse } = require('../utils/response');
const logger = require('../utils/logger');

/**
 * Simple authentication middleware for development
 * In production, this would integrate with AWS Cognito or another auth service
 * @param {Object} req Express request object
 * @param {Object} res Express response object
 * @param {Function} next Express next function
 */
function authenticate(req, res, next) {
  try {
    // For development/demo purposes, we'll use a simple approach
    // In production, this would validate JWT tokens from AWS Cognito
    
    const authHeader = req.get('Authorization');
    
    if (!authHeader) {
      return sendErrorResponse(res, 401, 'Authorization header required');
    }

    // Simple Bearer token check for demo
    if (!authHeader.startsWith('Bearer ')) {
      return sendErrorResponse(res, 401, 'Bearer token required');
    }

    const token = authHeader.replace('Bearer ', '');
    
    // For demo purposes, we'll accept any non-empty token
    // In production, you would validate the JWT token here
    if (!token || token.trim() === '') {
      return sendErrorResponse(res, 401, 'Invalid token');
    }

    // Extract user information from token
    // In production, this would come from the decoded JWT
    let userId;
    
    // Simple demo logic - in production, decode the JWT
    if (token === 'user1') {
      userId = 'user1@example.com';
    } else if (token === 'user2') {
      userId = 'user2@example.com';
    } else {
      // For any other token, use it as the user ID (demo only!)
      userId = `${token}@example.com`;
    }

    // Attach user info to request
    req.user = {
      id: userId,
      email: userId
    };

    logger.info(`Authenticated user: ${userId}`);
    next();
    
  } catch (error) {
    logger.error('Authentication error:', error);
    sendErrorResponse(res, 401, 'Authentication failed');
  }
}

/**
 * Get the current authenticated user's ID
 * @param {Object} req Express request object
 * @returns {string} User ID
 */
function getCurrentUser(req) {
  return req.user?.id;
}

module.exports = {
  authenticate,
  getCurrentUser
};
