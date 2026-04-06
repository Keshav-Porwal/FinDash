const buildRateLimiter = ({ windowMs, maxRequests, message }) => {
  const requestLog = new Map();

  // Periodic cleanup so memory does not grow forever in long-running sessions.
  setInterval(() => {
    const now = Date.now();
    const threshold = now - windowMs;

    requestLog.forEach((timestamps, key) => {
      const kept = timestamps.filter((time) => time > threshold);
      if (kept.length === 0) {
        requestLog.delete(key);
      } else {
        requestLog.set(key, kept);
      }
    });
  }, windowMs).unref();

  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const windowStart = now - windowMs;

    const recentRequests = (requestLog.get(key) || []).filter((time) => time > windowStart);

    if (recentRequests.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        error: message || 'Too many requests, please try again later',
      });
    }

    recentRequests.push(now);
    requestLog.set(key, recentRequests);

    // Simple hard cap to prevent unbounded growth from abusive traffic.
    if (requestLog.size > 10000) {
      requestLog.clear();
    }

    next();
  };
};

module.exports = { buildRateLimiter };
