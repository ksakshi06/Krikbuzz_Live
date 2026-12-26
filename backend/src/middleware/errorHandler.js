import env from '../config/env.js';

export function notFoundHandler(req, res, _next) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode === 500 && env.isProduction
      ? 'Internal server error'
      : err.message || 'Internal server error';

  console.error(`[ERROR] ${statusCode} - ${err.message}`);
  if (!env.isProduction && err.stack) {
    console.error(err.stack);
  }

  res.status(statusCode).json({
    error: message,
  });
}
