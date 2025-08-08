const request = require('supertest');
const app = require('../../src/server');

describe('Fragments API Integration Tests', () => {
  const validAuthHeader = 'Bearer user1';

  describe('GET /v1/fragments/health', () => {
    test('should return health status', async () => {
      const response = await request(app)
        .get('/v1/fragments/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('status', 'ok');
      expect(response.body.data).toHaveProperty('author');
      expect(response.body.data).toHaveProperty('version');
      expect(response.body.data).toHaveProperty('timestamp');
    });
  });

  describe('Authentication', () => {
    test('should require authentication for GET /v1/fragments', async () => {
      await request(app)
        .get('/v1/fragments')
        .expect(401);
    });

    test('should require Bearer token', async () => {
      await request(app)
        .get('/v1/fragments')
        .set('Authorization', 'Basic user1')
        .expect(401);
    });

    test('should accept valid Bearer token', async () => {
      await request(app)
        .get('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .expect(200);
    });
  });

  describe('POST /v1/fragments', () => {
    test('should create a new text fragment', async () => {
      const fragmentData = 'This is a test fragment';
      
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send(fragmentData)
        .expect(201);

      expect(response.body.status).toBe('ok');
      expect(response.body.fragment).toBeDefined();
      expect(response.body.fragment.type).toBe('text/plain');
      expect(response.body.fragment.size).toBe(fragmentData.length);
      expect(response.body.fragment.id).toBeDefined();
      expect(response.headers.location).toMatch(/\/v1\/fragments\/[a-f0-9-]+$/);
    });

    test('should create a new JSON fragment', async () => {
      const fragmentData = { message: 'Hello, world!' };
      
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'application/json')
        .send(fragmentData)
        .expect(201);

      expect(response.body.status).toBe('ok');
      expect(response.body.fragment.type).toBe('application/json');
      expect(response.body.fragment.size).toBeGreaterThan(0);
    });

    test('should reject unsupported content type', async () => {
      await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'application/pdf')
        .send('some data')
        .expect(415);
    });

    test('should require Content-Type header', async () => {
      // When no Content-Type is provided, server returns 415
      await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .send('some data')
        .expect(415);
    });
  });

  describe('GET /v1/fragments', () => {
    let fragmentId;

    beforeEach(async () => {
      // Create a fragment for testing
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send('Test fragment for GET tests');
      
      fragmentId = response.body.fragment.id;
    });

    test('should return user fragments (IDs only)', async () => {
      const response = await request(app)
        .get('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .expect(200);

      expect(response.body.status).toBe('ok');
      expect(response.body.data.fragments).toBeDefined();
      expect(Array.isArray(response.body.data.fragments)).toBe(true);
      expect(response.body.data.fragments).toContain(fragmentId);
    });

    test('should return expanded fragments when expand=1', async () => {
      const response = await request(app)
        .get('/v1/fragments?expand=1')
        .set('Authorization', validAuthHeader)
        .expect(200);

      expect(response.body.status).toBe('ok');
      expect(Array.isArray(response.body.data.fragments)).toBe(true);
      
      if (response.body.data.fragments.length > 0) {
        const fragment = response.body.data.fragments.find(f => f.id === fragmentId);
        expect(fragment).toBeDefined();
        expect(fragment).toHaveProperty('id');
        expect(fragment).toHaveProperty('ownerId');
        expect(fragment).toHaveProperty('type');
        expect(fragment).toHaveProperty('size');
        expect(fragment).toHaveProperty('created');
        expect(fragment).toHaveProperty('updated');
      }
    });
  });

  describe('GET /v1/fragments/:id', () => {
    let fragmentId;

    beforeEach(async () => {
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send('Test fragment metadata');
      
      fragmentId = response.body.fragment.id;
    });

    test('should return fragment metadata by ID', async () => {
      const response = await request(app)
        .get(`/v1/fragments/${fragmentId}`)
        .set('Authorization', validAuthHeader)
        .expect(200);

      expect(response.body.status).toBe('ok');
      expect(response.body.data.fragment).toBeDefined();
      expect(response.body.data.fragment.id).toBe(fragmentId);
      expect(response.body.data.fragment.type).toBe('text/plain');
    });

    test('should return 404 for non-existent fragment', async () => {
      await request(app)
        .get('/v1/fragments/non-existent-id')
        .set('Authorization', validAuthHeader)
        .expect(404);
    });
  });

  describe('GET /v1/fragments/:id/data', () => {
    let fragmentId;
    const testData = 'Test fragment data';

    beforeEach(async () => {
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send(testData);
      
      fragmentId = response.body.fragment.id;
    });

    test('should return fragment data by ID', async () => {
      const response = await request(app)
        .get(`/v1/fragments/${fragmentId}/data`)
        .set('Authorization', validAuthHeader)
        .expect(200);

      expect(response.text).toBe(testData);
      expect(response.headers['content-type']).toMatch(/text\/plain/);
    });

    test('should return 404 for non-existent fragment data', async () => {
      await request(app)
        .get('/v1/fragments/non-existent-id/data')
        .set('Authorization', validAuthHeader)
        .expect(404);
    });
  });

  describe('PUT /v1/fragments/:id', () => {
    let fragmentId;

    beforeEach(async () => {
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send('Original data');
      
      fragmentId = response.body.fragment.id;
    });

    test('should update fragment data', async () => {
      const newData = 'Updated data';
      
      const response = await request(app)
        .put(`/v1/fragments/${fragmentId}`)
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send(newData)
        .expect(200);

      expect(response.body.status).toBe('ok');
      expect(response.body.data.fragment.size).toBe(newData.length);
      
      // Verify data was actually updated
      const dataResponse = await request(app)
        .get(`/v1/fragments/${fragmentId}/data`)
        .set('Authorization', validAuthHeader)
        .expect(200);
      
      expect(dataResponse.text).toBe(newData);
    });

    test('should reject mismatched content type', async () => {
      await request(app)
        .put(`/v1/fragments/${fragmentId}`)
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'application/json')
        .send('{"data": "test"}')
        .expect(400);
    });

    test('should return 404 for non-existent fragment', async () => {
      await request(app)
        .put('/v1/fragments/non-existent-id')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send('test data')
        .expect(404);
    });
  });

  describe('DELETE /v1/fragments/:id', () => {
    let fragmentId;

    beforeEach(async () => {
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/plain')
        .send('Fragment to delete');
      
      fragmentId = response.body.fragment.id;
    });

    test('should delete fragment', async () => {
      const response = await request(app)
        .delete(`/v1/fragments/${fragmentId}`)
        .set('Authorization', validAuthHeader)
        .expect(200);

      expect(response.body.status).toBe('ok');
      
      // Verify fragment was deleted
      await request(app)
        .get(`/v1/fragments/${fragmentId}`)
        .set('Authorization', validAuthHeader)
        .expect(404);
    });

    test('should return 404 for non-existent fragment', async () => {
      await request(app)
        .delete('/v1/fragments/non-existent-id')
        .set('Authorization', validAuthHeader)
        .expect(404);
    });
  });

  describe('Format Conversion', () => {
    let markdownFragmentId;

    beforeEach(async () => {
      const response = await request(app)
        .post('/v1/fragments')
        .set('Authorization', validAuthHeader)
        .set('Content-Type', 'text/markdown')
        .send('# Hello World\n\nThis is a **test** fragment.');
      
      markdownFragmentId = response.body.fragment.id;
    });

    test('should convert markdown to HTML', async () => {
      const response = await request(app)
        .get(`/v1/fragments/${markdownFragmentId}/data.html`)
        .set('Authorization', validAuthHeader)
        .expect(200);

      expect(response.headers['content-type']).toMatch(/text\/html/);
      expect(response.text).toContain('<h1>Hello World</h1>');
      expect(response.text).toContain('<strong>test</strong>');
    });

    test('should convert markdown to plain text', async () => {
      const response = await request(app)
        .get(`/v1/fragments/${markdownFragmentId}/data.txt`)
        .set('Authorization', validAuthHeader)
        .expect(200);

      expect(response.headers['content-type']).toMatch(/text\/plain/);
      expect(response.text).toContain('Hello World');
      expect(response.text).toContain('test');
      expect(response.text).not.toContain('**');
      expect(response.text).not.toContain('#');
    });

    test('should reject unsupported conversion', async () => {
      await request(app)
        .get(`/v1/fragments/${markdownFragmentId}/data.pdf`)
        .set('Authorization', validAuthHeader)
        .expect(415);
    });
  });
});
