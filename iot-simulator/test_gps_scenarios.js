// Kiểm thử 7 tình huống thực tế của thiết bị GPS/GNSS (chạy độc lập < 1 giây)
// Chạy: node iot-simulator/test_gps_scenarios.js
const assert = require('assert');
const {
  getRecommendedIntervalSec,
  evaluateGpsPacket,
} = require('../activity/gps.policy');
const { hashDeviceKey } = require('../auth-jwt/device-auth.middleware');

const results = [];
function runCase(name, fn) {
  try {
    fn();
    results.push({ name, status: 'PASS' });
  } catch (err) {
    results.push({ name, status: 'FAIL', error: err.message });
  }
}

const t0 = 1766700000000;

// 1. Adaptive Interval theo 5 trạng thái
runCase('1. Chu kỳ gửi động (Chạy 10s / Cua gấp 1s / Chờ họp 120s / Trong bãi 0s)', () => {
  assert.strictEqual(getRecommendedIntervalSec({ acc: 1, speed: 55, lat: 21.09, lon: 105.92 }), 10);
  assert.strictEqual(getRecommendedIntervalSec({ acc: 1, speed: 40, harshBrake: 1, lat: 21.09, lon: 105.92 }), 1);
  assert.strictEqual(getRecommendedIntervalSec({ acc: 1, speed: 35, headingDelta: 30, lat: 21.09, lon: 105.92 }), 1);
  assert.strictEqual(getRecommendedIntervalSec({ acc: 0, speed: 0, lat: 21.0462, lon: 105.7830 }), 120);
  assert.strictEqual(getRecommendedIntervalSec({ acc: 0, speed: 0, lat: 21.1782, lon: 106.0710 }), 0);
});

// 2. Nhiễu nhảy tọa độ (GPS Teleportation > 150 km/h)
runCase('2. Lọc nhiễu nhảy tọa độ ảo 15 km trong 5s (không cộng khống km xăng)', () => {
  const res = evaluateGpsPacket({
    prevPoint: { lat: 21.1782, lon: 106.0710, timestamp: t0 },
    packet: { lat: 21.0462, lon: 105.7830, speed: 50, acc: 1, timestamp: t0 + 5000 },
    vehicle: { che_do_ky_thuat: null },
    activeOrder: { so_lenh: 'LDX-2026-001' },
  });
  assert.strictEqual(res.accept, false);
  assert.strictEqual(res.reason, 'GPS_TELEPORT_SPIKE');
  assert.strictEqual(res.addKm, 0);
});

// 3. Trôi tọa độ khi xe dừng (GPS Drift 8m)
runCase('3. Lọc trôi tọa độ (Drift < 15m khi dừng đèn đỏ -> addKm = 0)', () => {
  const res = evaluateGpsPacket({
    prevPoint: { lat: 21.04620, lon: 105.78300, timestamp: t0 },
    packet: { lat: 21.04625, lon: 105.78304, speed: 0, acc: 1, timestamp: t0 + 10000 },
    vehicle: { che_do_ky_thuat: null },
    activeOrder: { so_lenh: 'LDX-2026-001' },
  });
  assert.strictEqual(res.accept, true);
  assert.strictEqual(res.reason, 'STATIONARY_DRIFT_FILTERED');
  assert.strictEqual(res.addKm, 0);
});

// 4. Tắt máy chờ đoàn họp tại Bộ Công an (ngoài Geofence T07)
runCase('4. Tắt máy chờ đoàn họp ở 47 Phạm Văn Đồng (KHÔNG cắt chuyến sớm)', () => {
  const res = evaluateGpsPacket({
    prevPoint: { lat: 21.0465, lon: 105.7832, timestamp: t0 },
    packet: { lat: 21.0462, lon: 105.7830, speed: 0, acc: 0, timestamp: t0 + 10000 },
    vehicle: { che_do_ky_thuat: null },
    activeOrder: { so_lenh: 'LDX-2026-001' },
  });
  assert.strictEqual(res.accept, true);
  assert.strictEqual(res.shouldAutoFinish, false);
  assert.strictEqual(res.atDepot, false);
});

// 5. Về tới bãi đỗ T07 và tắt khóa điện ACC = 0
runCase('5. Về tới bãi Học viện T07 + ACC=0 -> Kích hoạt đóng chuyến & khóa GPS', () => {
  const res = evaluateGpsPacket({
    prevPoint: { lat: 21.1775, lon: 106.0702, timestamp: t0 },
    packet: { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0, timestamp: t0 + 10000 },
    vehicle: { che_do_ky_thuat: null },
    activeOrder: { so_lenh: 'LDX-2026-001' },
  });
  assert.strictEqual(res.accept, true);
  assert.strictEqual(res.atDepot, true);
  assert.strictEqual(res.shouldAutoFinish, true);
});

// 6. Mất sóng 4G gửi bù gói trùng lặp / sai thứ tự
runCase('6. Mất sóng 4G gửi bù gói trùng timestamp -> Chặn trùng lặp (Idempotency)', () => {
  const res = evaluateGpsPacket({
    prevPoint: { lat: 21.1420, lon: 105.9920, timestamp: t0 + 20000 },
    packet: { lat: 21.1400, lon: 105.9900, speed: 55, acc: 1, timestamp: t0 + 20000 },
    vehicle: { che_do_ky_thuat: null },
    activeOrder: { so_lenh: 'LDX-2026-001' },
  });
  assert.strictEqual(res.accept, false);
  assert.strictEqual(res.reason, 'DUPLICATE_OR_OUT_OF_ORDER');
});

// 7. Quyền riêng tư ngoài giờ + Chế độ kỹ thuật + Xác thực Device Key
runCase('7. Chặn xe không có lệnh, xe bảo dưỡng (Tech Mode) & kiểm tra hash X-Device-Key', () => {
  const noOrder = evaluateGpsPacket({
    prevPoint: null,
    packet: { lat: 21.10, lon: 105.90, speed: 40, acc: 1, timestamp: t0 },
    vehicle: { che_do_ky_thuat: null },
    activeOrder: null,
  });
  assert.strictEqual(noOrder.accept, false);
  assert.strictEqual(noOrder.reason, 'NO_ACTIVE_ORDER_PRIVACY');

  const techMode = evaluateGpsPacket({
    prevPoint: null,
    packet: { lat: 21.10, lon: 105.90, speed: 40, acc: 1, timestamp: t0 },
    vehicle: { che_do_ky_thuat: 'BAO_DUONG' },
    activeOrder: { so_lenh: 'LDX-2026-001' },
  });
  assert.strictEqual(techMode.accept, false);
  assert.strictEqual(techMode.reason, 'TECH_MODE_IGNORED');

  assert.notStrictEqual(hashDeviceKey('T07-KEY-ESP32-GPS-01'), hashDeviceKey('FAKE-KEY'));
});

const failed = results.filter((r) => r.status === 'FAIL');
console.log(`=== KẾT QUẢ KIỂM THỬ GPS/GNSS (${results.length - failed.length}/${results.length} PASS) ===`);
results.forEach((r) => {
  console.log(`[${r.status}] ${r.name}${r.error ? ' -> ' + r.error : ''}`);
});
if (failed.length > 0) process.exit(1);
