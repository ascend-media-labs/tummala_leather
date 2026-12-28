import { Router } from 'express';
import ApiResponse from '../utils/ApiResponse.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getDbStateLabel, isDbReady, pingDb } from '../config/db.js';
import env from '../config/env.js';

const router = Router();

router.get('/health', (req, res) => {
  const payload = {
    status: 'ok',
    requestId: req.id,
    uptimeSeconds: Math.floor(process.uptime()),
    environment: env.nodeEnv,
    database: {
      name: env.dbName,
      state: getDbStateLabel(),
    },
    integrations: {
      razorpayMode: env.razorpayMode,
      shiprocketMode: env.shiprocketMode,
    },
    timestamp: new Date().toISOString(),
  };

  res.status(200).json(new ApiResponse(200, payload, 'Tummala Group API is healthy'));
});

router.get(
  '/ready',
  asyncHandler(async (req, res) => {
    const dbReady = isDbReady() && (await pingDb());

    const payload = {
      status: dbReady ? 'ready' : 'not_ready',
      requestId: req.id,
      database: {
        name: env.dbName,
        state: getDbStateLabel(),
        connected: dbReady,
      },
      timestamp: new Date().toISOString(),
    };

    if (!dbReady) {
      return res.status(503).json({
        success: false,
        statusCode: 503,
        message: 'Service unavailable: database is not connected',
        data: payload,
      });
    }

    return res.status(200).json(new ApiResponse(200, payload, 'Tummala Group API is ready'));
  })
);

export default router;
