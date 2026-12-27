// Giả lập đa thiết bị GPS/GNSS ESP32-S3 cho đội xe Học viện KT&CN An ninh (T07)
// Mỗi thiết bị ESP32-GPS-xx gửi tọa độ theo đúng tuyến công tác riêng biệt + header X-Device-Key
// Cách chạy:
//   node iot-simulator/gps_sim.js ESP32-GPS-01
//   node iot-simulator/gps_sim.js ESP32-GPS-03
//   node iot-simulator/gps_sim.js --all   (chạy đồng thời nhiều thiết bị trên các tuyến khác nhau)

const API_URL = process.env.GPS_API_URL || 'http://localhost:4000/api/gps/ingest';

const DEVICE_ROUTES = {
  'ESP32-GPS-01': {
    label: '80A-012.34 · T07 ↔ 47 Phạm Văn Đồng (Bộ Công an)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1, note: 'Nổ máy tại bãi T07' },
      { lat: 21.1680, lon: 106.0380, speed: 48, acc: 1, note: 'Ra QL1A hướng Hà Nội' },
      { lat: 21.1420, lon: 105.9920, speed: 64, acc: 1, note: 'Qua Từ Sơn -> Cầu Phù Đổng' },
      { lat: 21.0950, lon: 105.9210, speed: 60, acc: 1, note: 'Vành đai 3 trên cao' },
      { lat: 21.0550, lon: 105.7850, speed: 24, acc: 1, harshBrake: 1, note: 'Phanh gấp gần Phạm Văn Đồng' },
      { lat: 21.0462, lon: 105.7830, speed: 0, acc: 0, note: 'Đỗ tại 47 Phạm Văn Đồng' },
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0, note: 'Về tới bãi T07' },
    ],
  },
  'ESP32-GPS-03': {
    label: '80A-018.56 · T07 ↔ Công an tỉnh Hải Dương',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1, note: 'Xuất phát tại bãi T07' },
      { lat: 21.1510, lon: 106.1250, speed: 54, acc: 1, note: 'Đi QL18 hướng Quế Võ' },
      { lat: 21.1120, lon: 106.1980, speed: 66, acc: 1, note: 'Qua Phả Lại -> QL37' },
      { lat: 20.9373, lon: 106.3146, speed: 0, acc: 0, note: 'Tới Công an tỉnh Hải Dương' },
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0, note: 'Về tới bãi T07' },
    ],
  },
  'ESP32-GPS-07': {
    label: '80A-077.12 · T07 ↔ ĐH Bách khoa Hà Nội',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1, note: 'Xuất phát tại bãi T07' },
      { lat: 21.0780, lon: 105.9320, speed: 62, acc: 1, note: 'Qua Cầu Thanh Trì' },
      { lat: 21.0056, lon: 105.8433, speed: 0, acc: 0, note: 'Tới ĐH Bách khoa Hà Nội' },
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0, note: 'Về tới bãi T07' },
    ],
  },
  'ESP32-GPS-15': {
    label: '80A-025.68 · T07 ↔ Khu CNC Hòa Lạc',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1, note: 'Xuất phát tại bãi T07' },
      { lat: 21.0310, lon: 105.8210, speed: 52, acc: 1, note: 'Vào Đại lộ Thăng Long' },
      { lat: 21.0128, lon: 105.5256, speed: 0, acc: 0, note: 'Tới Khu CNC Hòa Lạc' },
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0, note: 'Về tới bãi T07' },
    ],
  },
};

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runDevice(deviceId) {
  const cfg = DEVICE_ROUTES[deviceId] || DEVICE_ROUTES['ESP32-GPS-01'];
  const deviceKey = process.env.DEVICE_KEY || `T07-KEY-${deviceId}`;
  console.log(`[${deviceId}] Bắt đầu phát GNSS: ${cfg.label}`);
  for (let i = 0; i < cfg.points.length; i++) {
    const pt = cfg.points[i];
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Key': deviceKey,
      },
      body: JSON.stringify({
        deviceId,
        lat: pt.lat,
        lon: pt.lon,
        speed: pt.speed,
        acc: pt.acc,
        harshBrake: pt.harshBrake || 0,
      }),
    });
    const data = await res.json();
    console.log(`[${deviceId}] [${i + 1}/${cfg.points.length}] ${pt.note} ->`, data);
    await sleep(1800);
  }
  console.log(`[${deviceId}] Hoàn tất hành trình.`);
}

async function main() {
  const arg = process.argv[2] || 'ESP32-GPS-01';
  if (arg === '--all') {
    await Promise.all(Object.keys(DEVICE_ROUTES).map((id) => runDevice(id)));
  } else {
    await runDevice(arg);
  }
}

main().catch((e) => console.error('Lỗi giả lập (hãy chắc chắn Backend đang chạy ở port 4000):', e.message));
