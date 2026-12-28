import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';

describe('API Health, Readiness & Security Headers', () => {
  it('GET /api/v1/health returns 200 with requestId and standard envelope', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database.name).toBe('tummala_group');
    expect(res.body.data.integrations.razorpayMode).toBe('test');
    expect(res.body.data.integrations.shiprocketMode).toBe('sandbox');
  });

  it('GET /api/v1/ready returns 503 when database is disconnected', async () => {
    const res = await request(app).get('/api/v1/ready');

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.data.status).toBe('not_ready');
    expect(res.body.data.database.connected).toBe(false);
  });

  it('GET /api/v1/unknown-route returns 404 JSON error with requestId', async () => {
    const res = await request(app).get('/api/v1/unknown-route');

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.requestId).toBeTruthy();
  });
});
