/**
 * Create a successful API response
 * @param {*} data - Response data
 * @param {number} status - HTTP status code
 * @returns {Object} Formatted response object
 */
function createSuccessResponse(data, status = 200) {
  return {
    status: 'ok',
    data
  };
}

/**
 * Create an error API response
 * @param {number} status - HTTP status code
 * @param {string} message - Error message
 * @returns {Object} Formatted error response object
 */
function createErrorResponse(status, message) {
  return {
    status: 'error',
    error: {
      code: status,
      message
    }
  };
}

/**
 * Send a successful response
 * @param {Object} res - Express response object
 * @param {*} data - Response data
 * @param {number} status - HTTP status code
 */
function sendSuccessResponse(res, data, status = 200) {
  res.status(status).json(createSuccessResponse(data, status));
}

/**
 * Send an error response
 * @param {Object} res - Express response object
 * @param {number} status - HTTP status code
 * @param {string} message - Error message
 */
function sendErrorResponse(res, status, message) {
  res.status(status).json(createErrorResponse(status, message));
}

module.exports = {
  createSuccessResponse,
  createErrorResponse,
  sendSuccessResponse,
  sendErrorResponse
};
