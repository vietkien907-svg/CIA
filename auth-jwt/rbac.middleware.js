// Middleware tách riêng: Xác thực JWT & Phân quyền chặt RBAC theo Use Case
const { verifyAccessToken } = require('./jwt.service');

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Thiếu token xác thực (JWT)' });
  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch {
    return res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Không có quyền thực hiện chức năng này' });
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
