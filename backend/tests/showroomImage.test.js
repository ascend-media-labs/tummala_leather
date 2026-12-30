import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import * as db from '../src/config/db.js';
import { User } from '../src/models/index.js';
import { signAccessToken } from '../src/utils/tokens.js';

const url = '/api/v1/admin/showroom-images';
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',
  'base64'
);

function post(role = 'admin') {
  const user = { _id: '507f1f77bcf86cd799439011', role, isActive: true };
  vi.spyOn(User, 'findById').mockResolvedValue(user);
  return request(app)
    .post(url)
    .set('Authorization', 'Bearer ' + signAccessToken(user))
    .type('image/png');
}

afterEach(() => vi.restoreAllMocks());

describe('Showroom images', () => {
  it('stores the image separately and serves its original bytes to the storefront', async () => {
    const execute = vi
      .fn()
      .mockResolvedValueOnce([{}])
      .mockResolvedValueOnce([[{ mime_type: 'image/png', image_bytes: png }]]);
    vi.spyOn(db, 'isDbReady').mockReturnValue(true);
    vi.spyOn(db, 'getPool').mockReturnValue({ execute });
    const upload = await post().send(png).expect(201);
    const id = upload.body.data.id;
    expect(id).toMatch(/^[a-f0-9]{64}$/);
    expect(execute.mock.calls[0][1]).toEqual([id, 'image/png', png]);
    const result = await request(app)
      .get('/api/v1/storefront/showroom-images/' + id)
      .expect(200);
    expect(result.headers['content-type']).toBe('image/png');
    expect(result.body).toEqual(png);
  });
  it('restricts uploads to admins', async () => {
    await request(app).post(url).send(png).expect(401);
    await post('customer').send(png).expect(403);
  });
  it('rejects invalid files and unknown IDs', async () => {
    await post().send(Buffer.from('not a PNG')).expect(415);
    await request(app).get('/api/v1/storefront/showroom-images/bad').expect(404);
  });
});
