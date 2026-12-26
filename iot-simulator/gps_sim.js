// Giả lập hộp định vị GPS ESP32-S3 gửi tọa độ thật tuyến Bắc Ninh -> Hà Nội -> Bắc Ninh
// Chạy: node simulator/gps_sim.js

const API_URL = 'http://localhost:4000/api/gps/ingest';
const DEVICE_ID = 'ESP32-GPS-01'; // Xe 80A-012.34 (Lệnh LDX-2026-001)

const ROUTE = [
  { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1, note: 'Nổ máy tại bãi Học viện (Bắc Ninh)' },
  { lat: 21.1765, lon: 106.0620, speed: 32, acc: 1, note: 'Lăn bánh > 10 km/h -> Tự động Bắt đầu chuyến!' },
  { lat: 21.1680, lon: 106.0380, speed: 55, acc: 1, note: 'Đường Lý Thái Tổ -> Quốc lộ 1A' },
  { lat: 21.1420, lon: 105.9920, speed: 68, acc: 1, note: 'Qua Từ Sơn hướng cầu Phù Đổng' },
  { lat: 21.0950, lon: 105.9210, speed: 62, acc: 1, note: 'Vành đai 3 trên cao' },
  { lat: 21.0550, lon: 105.7850, speed: 24, acc: 1, harshBrake: 1, note: 'Phanh gấp gần nút giao Phạm Văn Đồng' },
  { lat: 21.0462, lon: 105.7830, speed: 0, acc: 0, note: 'Tắt máy chờ đoàn họp tại 47 Phạm Văn Đồng (KHÔNG cắt chuyến)' },
  { lat: 21.0950, lon: 105.9210, speed: 60, acc: 1, note: 'Đón đoàn quay về Học viện' },
  { lat: 21.1580, lon: 106.0250, speed: 52, acc: 1, note: 'Gần về tới Bắc Ninh' },
  { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0, note: 'Về tới bãi đỗ, tắt khóa điện ACC=0 (lần 1)' },
  { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0, note: 'Đỗ tại bãi > 5s -> Tự động Kết thúc & khóa GPS!' },
];

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  console.log(`Bắt đầu giả lập thiết bị ${DEVICE_ID} gửi tọa độ tới ${API_URL}...`);
  for (let i = 0; i < ROUTE.length; i++) {
    const pt = ROUTE[i];
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        deviceId: DEVICE_ID,
        lat: pt.lat,
        lon: pt.lon,
        speed: pt.speed,
        acc: pt.acc,
        harshBrake: pt.harshBrake || 0,
      }),
    });
    const data = await res.json();
    console.log(`[${i + 1}/${ROUTE.length}] ${pt.note} ->`, data);
    await sleep(i === ROUTE.length - 2 ? 5500 : 2000);
  }
  console.log('Hoàn tất giả lập hành trình!');
}

run().catch((e) => console.error('Lỗi giả lập (hãy chắc chắn Backend đang chạy ở port 4000):', e.message));
