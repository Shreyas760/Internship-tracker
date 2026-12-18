const request = require('supertest');
const app = require('../app');

describe('Health and error handling', () => {
  it('GET /api/health returns success', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.statusCode).toBe(404);
    expect(res.body.success).toBe(false);
  });
});