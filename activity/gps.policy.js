// Chính sách xử lý tín hiệu GPS/GNSS chuẩn T07 (Adaptive Interval + Lọc nhiễu + Geofence)

const T07_DEPOT = Object.freeze({ lat: 21.1782, lon: 106.0710, radiusMeters: 220 });
const MAX_REALISTIC_SPEED_KMH = 150; // Vượt ngưỡng này trong 1 bước nhảy -> coi là nhiễu GPS (teleport)
const MIN_MOVEMENT_METERS = 15;      // Dưới 15m khi đứng yên -> bỏ qua GPS drift để không cộng km ảo

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isInsideDepot(lat, lon) {
  return haversineMeters(lat, lon, T07_DEPOT.lat, T07_DEPOT.lon) <= T07_DEPOT.radiusMeters;
}

// Chu kỳ gửi tọa độ động (giây) theo trạng thái xe
function getRecommendedIntervalSec({ acc, speed = 0, headingDelta = 0, harshBrake = 0, lat, lon }) {
  if (harshBrake || Math.abs(headingDelta) >= 25) return 1; // Sự kiện khẩn / cua gấp -> gửi ngay
  if (acc && speed >= 10) return 10;                        // Đang chạy công vụ -> 10s/lần (chuẩn QCVN)
  if (acc && speed < 10) return 30;                         // Đang nổ máy chờ / tắc đường -> 30s/lần
  if (!acc && !isInsideDepot(lat, lon)) return 120;         // Tắt máy chờ đoàn họp ngoài bãi -> Heartbeat 2 phút
  return 0;                                                 // Tắt máy trong bãi T07 -> Ngủ sâu (không truyền GPS)
}

// Kiểm tra 1 gói tin GPS so với điểm trước đó (chống nhiễu, chống nhảy tọa độ, chống trùng gói)
function evaluateGpsPacket({ prevPoint, packet, vehicle, activeOrder }) {
  // 1. Chặn xe đang ở chế độ kỹ thuật (bảo dưỡng/đăng kiểm)
  if (vehicle?.che_do_ky_thuat) {
    return { accept: false, reason: 'TECH_MODE_IGNORED', addKm: 0 };
  }

  // 2. Chặn xe không có lệnh công vụ (bảo vệ quyền riêng tư ngoài giờ)
  if (!activeOrder) {
    return { accept: false, reason: 'NO_ACTIVE_ORDER_PRIVACY', addKm: 0 };
  }

  // 3. Chống gói tin trùng timestamp (Idempotency khi 4G gửi bù)
  if (prevPoint && packet.timestamp && prevPoint.timestamp && packet.timestamp <= prevPoint.timestamp) {
    return { accept: false, reason: 'DUPLICATE_OR_OUT_OF_ORDER', addKm: 0 };
  }

  let addKm = 0;
  if (prevPoint) {
    const distM = haversineMeters(prevPoint.lat, prevPoint.lon, packet.lat, packet.lon);
    const dtSec =
      packet.timestamp && prevPoint.timestamp
        ? Math.max(1, (packet.timestamp - prevPoint.timestamp) / 1000)
        : 10;
    const impliedSpeedKmh = (distM / 1000) / (dtSec / 3600);

    // 4. Lọc nhiễu nhảy tọa độ (GPS Teleportation / Multipath)
    if (impliedSpeedKmh > MAX_REALISTIC_SPEED_KMH) {
      return {
        accept: false,
        reason: 'GPS_TELEPORT_SPIKE',
        impliedSpeedKmh: Math.round(impliedSpeedKmh),
        addKm: 0,
      };
    }

    // 5. Lọc trôi tọa độ khi đứng yên (GPS Drift < 15m)
    if (distM < MIN_MOVEMENT_METERS && Number(packet.speed || 0) < 3) {
      return { accept: true, reason: 'STATIONARY_DRIFT_FILTERED', addKm: 0 };
    }

    addKm = Number((distM / 1000).toFixed(3));
  }

  // 6. Xử lý tắt máy giữa chuyến: ngoài bãi T07 -> KHÔNG cắt chuyến
  const atDepot = isInsideDepot(packet.lat, packet.lon);
  const shouldAutoFinish = !packet.acc && Number(packet.speed || 0) === 0 && atDepot;

  return {
    accept: true,
    reason: shouldAutoFinish ? 'READY_TO_AUTO_FINISH_AT_DEPOT' : 'RECORDED',
    addKm,
    atDepot,
    shouldAutoFinish,
  };
}

module.exports = {
  T07_DEPOT,
  haversineMeters,
  isInsideDepot,
  getRecommendedIntervalSec,
  evaluateGpsPacket,
};
