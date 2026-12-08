// Lightweight production security headers (zero extra dependencies)
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.removeHeader('X-Powered-By');
  next();
}

// Structured request logging + X-Response-Time latency header
function requestTelemetry(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    if (process.env.NODE_ENV !== 'test') {
      console.log(
        `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${ms.toFixed(1)}ms`
      );
    }
  });

  const origJson = res.json.bind(res);
  res.json = (body) => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    if (!res.headersSent) {
      res.setHeader('X-Response-Time', `${ms.toFixed(1)}ms`);
    }
    return origJson(body);
  };
  next();
}

// Sliding-window in-memory rate limiter for auth endpoints
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 40 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(key) || [];
    const recent = record.filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      return res
        .status(429)
        .json({ message: 'Too many requests. Please wait a moment and try again.' });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

module.exports = { securityHeaders, requestTelemetry, createRateLimiter };
