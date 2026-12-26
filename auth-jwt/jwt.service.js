// Module tách riêng: Ký & xác thực JWT (sẵn sàng nối khi làm Backend)
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 't07_fleet_secret_change_in_prod';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '12h';

function signAccessToken(user) {
  return jwt.sign(
    {
      id: user.ma_nguoi_dung,
      username: user.ten_dang_nhap,
      fullName: user.ho_ten,
      role: user.ma_code,
      unitId: user.ma_don_vi,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { signAccessToken, verifyAccessToken };
