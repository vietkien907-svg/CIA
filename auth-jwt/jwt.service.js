// Module tách riêng: Ký & xác thực JWT (hỗ trợ chạy độc lập hoặc gọi từ backend/)
const path = require('path');
const { createRequire } = require('module');

let jwt;
try {
  jwt = require('jsonwebtoken');
} catch {
  const backendRequire = createRequire(path.join(__dirname, '..', 'backend', 'package.json'));
  jwt = backendRequire('jsonwebtoken');
}

function getJwtSecret() {
  return process.env.JWT_SECRET || 't07_fleet_secret_change_in_prod';
}

function getJwtExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '12h';
}

function signAccessToken(user) {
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
    { expiresIn: getJwtExpiresIn() }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = { signAccessToken, verifyAccessToken };
