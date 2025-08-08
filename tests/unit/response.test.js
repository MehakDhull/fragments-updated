const { 
  createSuccessResponse, 
  createErrorResponse, 
  sendSuccessResponse, 
  sendErrorResponse 
} = require('../../src/utils/response');

describe('Response Utils', () => {
  describe('createSuccessResponse', () => {
    test('should create success response with data', () => {
      const data = { message: 'test' };
      const response = createSuccessResponse(data);
      
      expect(response).toEqual({
        status: 'ok',
        data
      });
    });

    test('should create success response with custom status', () => {
      const data = { message: 'test' };
      const response = createSuccessResponse(data, 201);
      
      expect(response).toEqual({
        status: 'ok',
        data
      });
    });
  });

  describe('createErrorResponse', () => {
    test('should create error response', () => {
      const response = createErrorResponse(404, 'Not Found');
      
      expect(response).toEqual({
        status: 'error',
        error: {
          code: 404,
          message: 'Not Found'
        }
      });
    });
  });

  describe('sendSuccessResponse', () => {
    test('should send success response', () => {
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };

      const data = { message: 'test' };
      sendSuccessResponse(mockRes, data, 201);

      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'ok',
        data
      });
    });

    test('should send success response with default status', () => {
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };

      const data = { message: 'test' };
      sendSuccessResponse(mockRes, data);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'ok',
        data
      });
    });
  });

  describe('sendErrorResponse', () => {
    test('should send error response', () => {
      const mockRes = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
      };

      sendErrorResponse(mockRes, 500, 'Server Error');

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        status: 'error',
        error: {
          code: 500,
          message: 'Server Error'
        }
      });
    });
  });
});
