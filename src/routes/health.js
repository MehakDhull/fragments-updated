const express = require('express');
const { sendSuccessResponse } = require('../utils/response');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /v1/fragments/health - Health check endpoint
 * Returns the health status of the service
 */
router.get('/', (req, res) => {
  try {
    const healthInfo = {
      status: 'ok',
      author: 'Student',
      githubUrl: 'https://github.com/student/fragments-microservice',
      version: process.env.npm_package_version || '1.0.0',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      memory: process.memoryUsage()
    };

    logger.info('Health check requested');
    sendSuccessResponse(res, healthInfo);
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(500).json({
      status: 'error',
      error: {
        code: 500,
        message: 'Health check failed'
      }
    });
  }
});

module.exports = router;
