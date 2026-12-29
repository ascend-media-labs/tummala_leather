import { afterEach, it, expect, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { AuditLog, User, SiteSettings } from '../src/models/index.js';
import { signAccessToken } from '../src/utils/tokens.js';
import { DEFAULT_HERO_3D } from '../src/constants/hero3dDefaults.js';

afterEach(() => vi.restoreAllMocks());

it('saves only the showroom settings and rejects an unsafe CTA before writing', async () => {
  const admin = {
    _id: '660000000000000000000001',
    role: 'admin',
    email: 'showroom@example.com',
    isActive: true,
  };
  vi.spyOn(User, 'findById').mockResolvedValue(admin);
  vi.spyOn(SiteSettings, 'findOne').mockResolvedValue(null);
  const save = vi
    .spyOn(SiteSettings, 'findOneAndUpdate')
    .mockImplementation(async (_, update) => ({ _id: 'showroom', ...update.$set }));
  vi.spyOn(AuditLog, 'create').mockResolvedValue({});
  const patch = (hero3d) =>
    request(app)
      .patch('/api/v1/admin/settings')
      .set('Authorization', 'Bearer ' + signAccessToken(admin))
      .send({ hero3d });
  const hero = { ...DEFAULT_HERO_3D, rotationSpeed: 0.5, swapDurationMs: 800 };
  const res = await patch(hero);
  expect(res.status).toBe(200);
  expect(res.body.data.settings.hero3d).toEqual(hero);
  expect(save.mock.calls[0][1].$set).toEqual({ key: 'default', hero3d: hero });
  const bad = await patch({
    ...hero,
    items: [{ ...hero.items[0], ctaLink: 'javascript:alert(1)' }],
  });
  expect(bad.status).toBe(400);
  expect(save).toHaveBeenCalledTimes(1);
});
