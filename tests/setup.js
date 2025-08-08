// Test setup file
require('dotenv').config({ path: '.env.test' });

// Set NODE_ENV to test
process.env.NODE_ENV = 'test';

// Clear test data before each test
beforeEach(() => {
  if (process.env.NODE_ENV === 'test') {
    try {
      const { clearTestData } = require('../src/services/fragmentService.test.mock');
      clearTestData();
    } catch (error) {
      // Service might not be loaded yet
    }
  }
});
