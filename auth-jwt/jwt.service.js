// Module tách riêng: Ký, xác thực & thu hồi JWT (HS256 + jti + iss/aud + Revocation Blacklist)
const path = require('path');
const crypto = require('crypto');
const { createRequire } = require('module');

let jwt;
try {
  jwt = require('jsonwebtoken');
} catch {
  const backendRequire = createRequire(path.join(__dirname, '..', 'backend', 'package.json'));
  jwt = backendRequire('jsonwebtoken');
}

const JWT_ISSUER = 't07-fleet-auth';
const JWT_AUDIENCE = 't07-fleet-api';

// Bộ nhớ thu hồi JWT theo jti (khi đăng xuất hoặc đổi mật khẩu -> vô hiệu hóa token ngay lập tức)
const revokedJtiMap = new Map();

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || 't07_fleet_dev_secret_change_in_prod_32chars';
  if (process.env.NODE_ENV === 'production' && secret.length < 32) {
    throw new Error('JWT_SECRET phải dài tối thiểu 32 ký tự trong môi trường production');
  }
  return secret;
}

function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '4h';
}

function signAccessToken(user) {
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      id: user.ma_nguoi_dung,
      username: user.ten_dang_nhap,
      fullName: user.ho_ten,
      role: user.ma_code,
      unitId: user.ma_don_vi,
      unitCode: user.ma_ky_hieu || null,
    },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      expiresIn: getJwtExpiresIn(),
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      jwtid: jti,
    }
  );
}

function revokeToken(jti, expSeconds) {
  if (!jti) return;
  const expiresAt = expSeconds ? expSeconds * 1000 : Date.now() + 4 * 60 * 60 * 1000;
  revokedJtiMap.set(jti, expiresAt);
  const now = Date.now();
  for (const [k, exp] of revokedJtiMap.entries()) {
    if (exp <= now) revokedJtiMap.delete(k);
  }
}

function isTokenRevoked(jti) {
  if (!jti) return false;
  const exp = revokedJtiMap.get(jti);
  if (!exp) return false;
  if (exp <= Date.now()) {
    revokedJtiMap.delete(jti);
    return false;
  }
  return true;
}

function verifyAccessToken(token) {
  const decoded = jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
  });
  if (isTokenRevoked(decoded.jti)) {
    const err = new Error('Token đã bị thu hồi (đã đăng xuất hoặc đổi mật khẩu)');
    err.code = 'TOKEN_REVOKED';
    throw err;
  }
  return decoded;
}

module.exports = {
  signAccessToken,
  verifyAccessToken,
  revokeToken,
  isTokenRevoked,
};
