import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { logger } from './logger';

export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export const badRequest = (msg: string) => new AppError(400, 'bad_request', msg);
export const unauthorized = (msg = 'Please log in') => new AppError(401, 'unauthorized', msg);
export const forbidden = (msg = 'Not allowed') => new AppError(403, 'forbidden', msg);
export const notFound = (what = 'Resource') => new AppError(404, 'not_found', `${what} not found`);
export const conflict = (msg: string) => new AppError(409, 'conflict', msg);

/** Raised when the AI returned something we could not use, even after one repair attempt. */
export class AiOutputError extends AppError {
  constructor(message = 'The AI gave an unusable answer. Please try again.') {
    super(502, 'ai_output_invalid', message);
  }
}

export const notFoundHandler: RequestHandler = (req, _res, next) => next(notFound(`Route ${req.method} ${req.path}`));

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: { code: 'validation_error', message: 'Invalid input', issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) },
    });
    return;
  }
  if (err instanceof AppError) {
    if (err.status >= 500) logger.error(err.message, { code: err.code, path: req.path });
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  // multer and body-parser errors carry a status
  const status = typeof err?.status === 'number' ? err.status : typeof err?.code === 'string' && err.code.startsWith('LIMIT_') ? 413 : 500;
  if (status >= 500) logger.error('Unhandled error', { path: req.path, err: String(err?.stack || err) });
  res.status(status).json({ error: { code: status === 500 ? 'internal_error' : 'request_error', message: status === 500 ? 'Something went wrong' : String(err.message) } });
};
