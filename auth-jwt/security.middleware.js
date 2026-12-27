// Module bảo mật dùng chung: Rate Limiter, Khóa chống Brute-force, Mật khẩu mạnh, Timing-Safe Compare
const crypto = require('crypto');

// 1. Sliding-Window Rate Limiter (chống brute-force & DDoS tầng ứng dụng, zero-dependency)
function createRateLimiter({ windowMs = 5 * 60 * 1000, max = 60, message = 'Quá nhiều yêu cầu, vui lòng thử lại sau' } = {}) {
  const hits = new Map();

  return function rateLimitMiddleware(req, res, next) {
    const key = `${req.ip || 'unknown'}:${req.baseUrl || ''}${req.path || ''}`;
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((ts) => now - ts < windowMs);
    if (arr.length >= max) {
      const retryAfterSec = Math.ceil((windowMs - (now - arr[0])) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: `${message} (thử lại sau ${retryAfterSec}s)`,
        retryAfterSec,
      });
    }
    arr.push(now);
    hits.set(key, arr);
    return next();
  };
}

// 2. Account Lockout chống dò mật khẩu (sai 5 lần liên tiếp -> khóa tạm 15 phút)
function createLoginLockout({ maxAttempts = 5, lockDurationMs = 15 * 60 * 1000 } = {}) {
  const records = new Map();

  function isLocked(username) {
    const key = String(username || '').toLowerCase();
    const rec = records.get(key);
    if (!rec || !rec.lockedUntil) return { locked: false, remainingSec: 0 };
    const diff = rec.lockedUntil - Date.now();
    if (diff <= 0) {
      records.delete(key);
      return { locked: false, remainingSec: 0 };
    }
    return { locked: true, remainingSec: Math.ceil(diff / 1000) };
  }

  function recordFailure(username) {
    const key = String(username || '').toLowerCase();
    const rec = records.get(key) || { count: 0, lockedUntil: null };
    rec.count += 1;
    if (rec.count >= maxAttempts) {
      rec.lockedUntil = Date.now() + lockDurationMs;
    }
    records.set(key, rec);
    return {
      attempts: rec.count,
      remainingAttempts: Math.max(0, maxAttempts - rec.count),
      justLocked: rec.count >= maxAttempts,
      lockMinutes: Math.round(lockDurationMs / 60000),
    };
  }

  function clearFailures(username) {
    records.delete(String(username || '').toLowerCase());
  }

  return { isLocked, recordFailure, clearFailures };
}

// 3. Kiểm tra chính sách mật khẩu mạnh chuẩn an toàn thông tin
function validateStrongPassword(password = '') {
  const p = String(password);
  if (p.length < 8) return { valid: false, reason: 'Mật khẩu phải có ít nhất 8 ký tự' };
  if (!/[A-Z]/.test(p)) return { valid: false, reason: 'Mật khẩu phải chứa ít nhất 1 chữ in hoa (A-Z)' };
  if (!/[a-z]/.test(p)) return { valid: false, reason: 'Mật khẩu phải chứa ít nhất 1 chữ thường (a-z)' };
  if (!/[0-9]/.test(p)) return { valid: false, reason: 'Mật khẩu phải chứa ít nhất 1 chữ số (0-9)' };
  return { valid: true };
}

// 4. So sánh chuỗi băm chống Timing Attack (Constant-Time)
function timingSafeEqualHex(a = '', b = '') {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = {
  createRateLimiter,
  createLoginLockout,
  validateStrongPassword,
  timingSafeEqualHex,
};
