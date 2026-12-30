import { createHash } from 'node:crypto';
import { getPool, isDbReady } from '../config/db.js';
import asyncHandler from '../utils/asyncHandler.js';
import ApiError from '../utils/ApiError.js';
import ApiResponse from '../utils/ApiResponse.js';

function imageType(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 24) return null;
  if (
    bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
    bytes.toString('ascii', 12, 16) === 'IHDR'
  )
    return 'image/png';
  if (
    bytes[0] === 255 &&
    bytes[1] === 216 &&
    bytes[2] === 255 &&
    bytes.at(-2) === 255 &&
    bytes.at(-1) === 217
  )
    return 'image/jpeg';
  if (
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 15) === 'WEBPVP8' &&
    bytes.readUInt32LE(4) + 8 === bytes.length
  )
    return 'image/webp';
  return null;
}

export const uploadShowroomImage = asyncHandler(async (req, res) => {
  const bytes = req.body;
  const type = imageType(bytes);
  if (!type || !req.is(type)) throw new ApiError(415, 'Choose a valid JPEG, PNG or WebP image');
  if (!isDbReady()) throw new ApiError(503, 'Image storage unavailable');
  const id = createHash('sha256').update(bytes).digest('hex');
  await getPool().execute(
    'INSERT INTO showroom_images (id, mime_type, image_bytes) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE id = id',
    [id, type, bytes]
  );
  return res.status(201).json(new ApiResponse(201, { id }, 'Image uploaded'));
});

export const getShowroomImage = asyncHandler(async (req, res) => {
  if (!/^[a-f0-9]{64}$/.test(req.params.id)) throw new ApiError(404, 'Image not found');
  if (!isDbReady()) throw new ApiError(503, 'Image storage unavailable');
  const [rows] = await getPool().execute(
    'SELECT mime_type, image_bytes FROM showroom_images WHERE id = ?',
    [req.params.id]
  );
  if (!rows.length) throw new ApiError(404, 'Image not found');
  return res
    .set({
      'Content-Type': rows[0].mime_type,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Cross-Origin-Resource-Policy': 'cross-origin',
      'X-Content-Type-Options': 'nosniff',
    })
    .send(rows[0].image_bytes);
});
