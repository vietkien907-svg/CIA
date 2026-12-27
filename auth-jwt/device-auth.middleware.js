// Middleware xác thực thiết bị GPS (ESP32 / Simulator) bằng X-Device-Key (SHA-256)
const crypto = require('crypto');
const { timingSafeEqualHex } = require('./security.middleware');

function hashDeviceKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey || '')).digest('hex');
}

function createDeviceAuthMiddleware(pool) {
  return async function authenticateDevice(req, res, next) {
    const deviceId = req.body?.deviceId || req.headers['x-device-id'];
    const rawKey = req.headers['x-device-key'];
    if (!deviceId || !rawKey) {
      return res.status(401).json({ error: 'Thiếu mã thiết bị hoặc X-Device-Key' });
    }
    try {
      const { rows } = await pool.query(
        'SELECT ma_xe, bien_kiem_soat, ma_thiet_bi_iot, device_key_hash, cert_status, che_do_ky_thuat FROM phuong_tien WHERE ma_thiet_bi_iot = $1',
        [deviceId]
      );
      const vehicle = rows[0];
      if (!vehicle) return res.status(401).json({ error: 'Thiết bị GPS không tồn tại trong hệ thống' });
      if (vehicle.cert_status !== 'HIEU_LUC') {
        return res.status(403).json({ error: 'Chứng chỉ thiết bị GPS đã bị thu hồi' });
      }
      if (!vehicle.device_key_hash || !timingSafeEqualHex(vehicle.device_key_hash, hashDeviceKey(rawKey))) {
        return res.status(401).json({ error: 'X-Device-Key không hợp lệ' });
      }
      req.deviceVehicle = vehicle;
      return next();
    } catch (err) {
      return res.status(500).json({ error: 'Lỗi xác thực thiết bị GPS' });
    }
  };
}

module.exports = { hashDeviceKey, createDeviceAuthMiddleware };
