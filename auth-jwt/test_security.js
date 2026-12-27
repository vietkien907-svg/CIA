// Bộ kiểm thử tự động 6 lớp bảo mật cho hệ thống T07 (< 1 giây)
// Chạy: node auth-jwt/test_security.js
const assert = require('assert');
const { signAccessToken, verifyAccessToken, revokeToken } = require('./jwt.service');
const {
  createLoginLockout,
  validateStrongPassword,
  timingSafeEqualHex,
} = require('./security.middleware');
const { hashDeviceKey } = require('./device-auth.middleware');

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, status: 'PASS' });
  } catch (e) {
    results.push({ name, status: 'FAIL', error: e.message });
  }
}

test('1. JWT HS256 gắn jti + iss/aud + unitCode và verify thành công', () => {
  const token = signAccessToken({
    ma_nguoi_dung: 5,
    ten_dang_nhap: 'laixe1',
    ho_ten: 'Nguyễn Văn Tài',
    ma_code: 'LAI_XE',
    ma_don_vi: 2,
    ma_ky_hieu: 'P7',
  });
  const decoded = verifyAccessToken(token);
  assert.strictEqual(decoded.role, 'LAI_XE');
  assert.strictEqual(decoded.iss, 't07-fleet-auth');
  assert.strictEqual(decoded.aud, 't07-fleet-api');
  assert.ok(decoded.jti && decoded.jti.length >= 30);
});

test('2. Thu hồi JWT ngay lập tức (Blacklist jti) khi Đăng xuất / Đổi mật khẩu', () => {
  const token = signAccessToken({
    ma_nguoi_dung: 1,
    ten_dang_nhap: 'canbo',
    ho_ten: 'Tô Nguyên Vũ',
    ma_code: 'CAN_BO',
    ma_don_vi: 3,
    ma_ky_hieu: 'KCNTT',
  });
  const decoded = verifyAccessToken(token);
  revokeToken(decoded.jti, decoded.exp);
  assert.throws(() => verifyAccessToken(token), /thu hồi/);
});

test('3. Chống Brute-Force: Sai mật khẩu 5 lần liên tiếp -> Khóa tạm 15 phút', () => {
  const lock = createLoginLockout({ maxAttempts: 5, lockDurationMs: 15 * 60 * 1000 });
  for (let i = 1; i <= 4; i++) {
    const f = lock.recordFailure('admin');
    assert.strictEqual(f.justLocked, false);
  }
  const f5 = lock.recordFailure('admin');
  assert.strictEqual(f5.justLocked, true);
  assert.strictEqual(lock.isLocked('admin').locked, true);
  lock.clearFailures('admin');
  assert.strictEqual(lock.isLocked('admin').locked, false);
});

test('4. Chính sách mật khẩu mạnh (>= 8 ký tự, chữ hoa, chữ thường, số)', () => {
  assert.strictEqual(validateStrongPassword('123456').valid, false);
  assert.strictEqual(validateStrongPassword('abcdef12').valid, false);
  assert.strictEqual(validateStrongPassword('T07Fleet@2026').valid, true);
});

test('5. So sánh Device-Key SHA-256 chống Timing Attack (timingSafeEqual)', () => {
  const h1 = hashDeviceKey('T07-KEY-ESP32-GPS-01');
  const h2 = hashDeviceKey('T07-KEY-ESP32-GPS-01');
  const hBad = hashDeviceKey('T07-KEY-ESP32-GPS-99');
  assert.strictEqual(timingSafeEqualHex(h1, h2), true);
  assert.strictEqual(timingSafeEqualHex(h1, hBad), false);
});

test('6. Server Backend Phase 1 khởi động sạch cùng toàn bộ middleware bảo mật', () => {
  const { app } = require('../backend/src/server');
  assert.ok(app);
});

const failed = results.filter((r) => r.status === 'FAIL');
console.log(`=== KIỂM THỬ BẢO MẬT T07 (${results.length - failed.length}/${results.length} PASS) ===`);
results.forEach((r) => console.log(`[${r.status}] ${r.name}${r.error ? ' -> ' + r.error : ''}`));
if (failed.length > 0) process.exit(1);
