import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';
import { redactSensitiveData } from '../utils/redact.js';

export const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  const errors = err.errors || [];

  if (err.name === 'CastError') {
    statusCode = 400;
    message = env.nodeEnv === 'production' ? 'Invalid resource identifier' : `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `Duplicate value for ${field}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request payload exceeds the allowed size limit';
  }

  if (env.nodeEnv === 'production' && statusCode >= 500) {
    message = 'Internal Server Error';
  }

  if (env.nodeEnv !== 'test' && statusCode >= 500) {
    console.error('[ERROR]', {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl,
      statusCode,
      message: err.message,
      body: redactSensitiveData(req.body),
    });
  }

  const responsePayload = {
    success: false,
    message,
    errors,
    requestId: req.id,
    ...(env.nodeEnv === 'development' && { stack: err.stack }),
  };

  res.status(statusCode).json(responsePayload);
};
