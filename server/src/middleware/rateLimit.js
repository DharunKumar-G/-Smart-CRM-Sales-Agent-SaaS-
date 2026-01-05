/**
 * Simple in-memory rate limiter
 * For production, use Redis-based solution
 */

const requests = new Map();

export const rateLimiter = (options = {}) => {
  const {
    windowMs = 60 * 1000,  // 1 minute
    maxRequests = 100,      // max requests per window
    message = 'Too many requests, please try again later'
  } = options;

  return (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    const now = Date.now();

    if (!requests.has(key)) {
      requests.set(key, { count: 1, startTime: now });
      return next();
    }

    const record = requests.get(key);

    // Reset window if expired
    if (now - record.startTime > windowMs) {
      requests.set(key, { count: 1, startTime: now });
      return next();
    }

    // Increment count
    record.count++;

    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        message,
        retryAfter: Math.ceil((record.startTime + windowMs - now) / 1000)
      });
    }

    next();
  };
};

// Stricter rate limit for AI endpoints
export const aiRateLimiter = rateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message: 'AI query limit reached. Please wait before trying again.'
});
