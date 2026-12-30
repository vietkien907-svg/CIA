import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Radio, Play, Square, ShieldCheck, Cpu, Navigation, Satellite, RotateCcw } from 'lucide-react';
import { apiFetch, getSavedUser } from '../../shared/api';

const ROUTE_COLORS = ['#1F5E3B', '#1D4ED8', '#B45309', '#7C3AED', '#BE123C', '#0F766E', '#C2410C', '#0369A1'];

// 16 vị trí & tuyến kiểm thử gọn gàng, bám đúng hướng đường thực tế từ bãi T07 (Bắc Ninh)
const DEVICE_TEST_LOCATIONS = {
  'ESP32-GPS-01': {
    area: '47 Phạm Văn Đồng · Bộ Công an (Hà Nội)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.1420, lon: 105.9920, speed: 58, acc: 1 },
      { lat: 21.0950, lon: 105.9210, speed: 62, acc: 1 },
      { lat: 21.0550, lon: 105.7850, speed: 24, acc: 1, harshBrake: 1 },
      { lat: 21.0462, lon: 105.7830, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-02': {
    area: '44 Yết Kiêu · Trụ sở Bộ Công an (Hoàn Kiếm)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.1120, lon: 105.9550, speed: 54, acc: 1 },
      { lat: 21.0480, lon: 105.8790, speed: 40, acc: 1 },
      { lat: 21.0226, lon: 105.8434, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-03': {
    area: 'Công an tỉnh Hải Dương (QL18 / QL37)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.1120, lon: 106.1980, speed: 64, acc: 1 },
      { lat: 21.0410, lon: 106.2750, speed: 58, acc: 1 },
      { lat: 20.9373, lon: 106.3146, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-04': {
    area: 'Sân bay Quốc tế Nội Bài (Sóc Sơn)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.1950, lon: 106.0120, speed: 66, acc: 1 },
      { lat: 21.2110, lon: 105.9320, speed: 74, acc: 1 },
      { lat: 21.2187, lon: 105.8042, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-05': {
    area: 'ĐH Bách khoa Hà Nội (Hai Bà Trưng)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.0780, lon: 105.9320, speed: 60, acc: 1 },
      { lat: 21.0290, lon: 105.8980, speed: 42, acc: 1 },
      { lat: 21.0056, lon: 105.8433, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-06': {
    area: 'Khu CNC Hòa Lạc (Đại lộ Thăng Long)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.0310, lon: 105.8210, speed: 54, acc: 1 },
      { lat: 21.0060, lon: 105.7120, speed: 78, acc: 1 },
      { lat: 21.0128, lon: 105.5256, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-07': {
    area: 'Công an tỉnh Bắc Giang (CT01)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.2150, lon: 106.1120, speed: 68, acc: 1 },
      { lat: 21.2510, lon: 106.1580, speed: 72, acc: 1 },
      { lat: 21.2731, lon: 106.1946, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-08': {
    area: 'TP. Hải Phòng (Cao tốc Hà Nội – Hải Phòng)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 20.9850, lon: 106.1420, speed: 82, acc: 1 },
      { lat: 20.9120, lon: 106.4250, speed: 88, acc: 1 },
      { lat: 20.8449, lon: 106.6881, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-09': {
    area: 'Công an tỉnh Hưng Yên (QL38)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.0890, lon: 106.0580, speed: 56, acc: 1 },
      { lat: 20.9120, lon: 106.0510, speed: 62, acc: 1 },
      { lat: 20.6464, lon: 106.0511, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-10': {
    area: 'Khu Công nghiệp Yên Phong (Bắc Ninh)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.1860, lon: 106.0350, speed: 48, acc: 1 },
      { lat: 21.1960, lon: 105.9980, speed: 54, acc: 1 },
      { lat: 21.2015, lon: 105.9620, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-11': {
    area: 'Công an tỉnh Thái Nguyên (CT07)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.2850, lon: 105.8750, speed: 70, acc: 1 },
      { lat: 21.4320, lon: 105.8590, speed: 74, acc: 1 },
      { lat: 21.5942, lon: 105.8482, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-12': {
    area: 'Công an tỉnh Vĩnh Phúc (TP. Vĩnh Yên)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.2380, lon: 105.7850, speed: 64, acc: 1 },
      { lat: 21.2810, lon: 105.6820, speed: 68, acc: 1 },
      { lat: 21.3089, lon: 105.6049, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-13': {
    area: 'Bệnh viện 19-8 Bộ Công an (Cầu Giấy)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.1120, lon: 105.9450, speed: 58, acc: 1 },
      { lat: 21.0510, lon: 105.8120, speed: 46, acc: 1 },
      { lat: 21.0319, lon: 105.7787, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-14': {
    area: 'Bệnh viện Đa khoa tỉnh Bắc Ninh',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.1745, lon: 106.0660, speed: 42, acc: 1 },
      { lat: 21.1704, lon: 106.0598, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-15': {
    area: 'Học viện An ninh nhân dân (Hà Đông)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.0840, lon: 105.9150, speed: 55, acc: 1 },
      { lat: 21.0050, lon: 105.8210, speed: 38, acc: 1 },
      { lat: 20.9806, lon: 105.7876, speed: 0, acc: 0 },
    ],
  },
  'ESP32-GPS-16': {
    area: 'Công an TP. Hà Nội (87 Trần Hưng Đạo)',
    points: [
      { lat: 21.1782, lon: 106.0710, speed: 0, acc: 1 },
      { lat: 21.0950, lon: 105.9210, speed: 52, acc: 1 },
      { lat: 21.0390, lon: 105.8710, speed: 36, acc: 1 },
      { lat: 21.0235, lon: 105.8452, speed: 0, acc: 0 },
    ],
  },
};

function getDeviceTestProfile(vehicle) {
  const code = vehicle?.ma_thiet_bi_iot;
  if (code && DEVICE_TEST_LOCATIONS[code]) return DEVICE_TEST_LOCATIONS[code];
  const keys = Object.keys(DEVICE_TEST_LOCATIONS);
  const idx = Math.abs(Number(vehicle?.ma_xe || 0)) % keys.length;
  return DEVICE_TEST_LOCATIONS[keys[idx]];
}

function getVehicleColor(maXe) {
  return ROUTE_COLORS[Math.abs(Number(maXe || 0)) % ROUTE_COLORS.length];
}

export default function MapPage() {
  const currentUser = getSavedUser();
  const canViewFleetGps = ['PHONG_7', 'LD_PHONG_7', 'BAN_GIAM_DOC'].includes(currentUser?.role);

  const mapRef = useRef(null);
  const leafletMap = useRef(null);
  const activeLayersRef = useRef([]);
  const runIdRef = useRef(0);

  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [testingDeviceId, setTestingDeviceId] = useState(null);
  const [liveLog, setLiveLog] = useState([]);

  function clearMapOverlays() {
    const map = leafletMap.current;
    if (!map) return;
    activeLayersRef.current.forEach((l) => map.removeLayer(l));
    activeLayersRef.current = [];
  }

  // Mặc định chỉ hiển thị chấm vị trí hiện tại của xe đang chạy (KHÔNG vẽ chồng nhiều tuyến gây rối mắt)
  function renderOverviewMarkers(activeTrips) {
    const map = leafletMap.current;
    if (!map) return;
    clearMapOverlays();
    const layers = [];
    activeTrips.forEach((t) => {
      if (!t.points || t.points.length === 0) return;
      const color = getVehicleColor(t.ma_xe);
      const last = t.points[t.points.length - 1];
      const marker = L.circleMarker([last.lat, last.lon], {
        radius: 9,
        color: '#ffffff',
        weight: 2.5,
        fillColor: last.acc ? color : '#9A6B16',
        fillOpacity: 1,
      })
        .bindPopup(
          `<b>${t.bien_kiem_soat}</b> · <code>${t.ma_thiet_bi_iot || 'GPS'}</code><br/>` +
            `Lệnh: ${t.so_lenh} · Lái xe: ${t.ten_lai_xe}<br/>` +
            `Tốc độ: <b>${last.speed} km/h</b> · Tổng: <b>${t.tong_km_gps} km</b>`
        )
        .addTo(map);
      layers.push(marker);
    });
    activeLayersRef.current = layers;
  }

  async function loadActive(keepOverlay = false) {
    const [activeData, vehData] = await Promise.all([
      apiFetch('/gps/active'),
      apiFetch('/vehicles'),
    ]);
    setTrips(activeData);
    setVehicles(vehData);
    if (!keepOverlay) renderOverviewMarkers(activeData);
  }

  // Bấm vào 1 xe đang chạy -> chỉ vẽ đúng tuyến sạch của 1 xe đó (giới hạn 12 điểm gần nhất để không rối)
  function focusTrip(t) {
    runIdRef.current += 1;
    setTestingDeviceId(null);
    setSelectedOrderId(t.ma_lenh);

    const map = leafletMap.current;
    if (!map || !t.points?.length) return;
    clearMapOverlays();

    const color = getVehicleColor(t.ma_xe);
    const recentPts = t.points.slice(-12);
    const latlngs = recentPts.map((p) => [p.lat, p.lon]);
    const last = recentPts[recentPts.length - 1];

    const poly = L.polyline(latlngs, { color, weight: 4, opacity: 0.9 }).addTo(map);
    const mk = L.circleMarker([last.lat, last.lon], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: color,
      fillOpacity: 1,
    })
      .bindPopup(
        `<b>${t.bien_kiem_soat}</b> · <code>${t.ma_thiet_bi_iot || 'GPS'}</code><br/>` +
          `Lệnh: ${t.so_lenh} · Lái xe: ${t.ten_lai_xe}<br/>` +
          `Tốc độ: <b>${last.speed} km/h</b> · Tổng: <b>${t.tong_km_gps} km</b>`
      )
      .addTo(map);
    activeLayersRef.current = [poly, mk];
    map.fitBounds(poly.getBounds(), { padding: [50, 50], maxZoom: 13 });
    mk.openPopup();
  }

  function resetMapView() {
    runIdRef.current += 1;
    setTestingDeviceId(null);
    setSelectedOrderId(null);
    renderOverviewMarkers(trips);
    if (leafletMap.current) {
      leafletMap.current.setView([21.12, 105.98], 10, { animate: true });
    }
  }

  // Kiểm thử RIÊNG 1 thiết bị trên 1 đường duy nhất sạch sẽ (xóa mọi đường chồng chéo khác)
  async function testSingleDevice(vehicle) {
    const deviceId = vehicle.ma_thiet_bi_iot;
    if (!deviceId) return;

    const myRunId = runIdRef.current + 1;
    runIdRef.current = myRunId;
    setSelectedOrderId(null);
    setTestingDeviceId(deviceId);
    clearMapOverlays();

    const profile = getDeviceTestProfile(vehicle);
    const color = getVehicleColor(vehicle.ma_xe);
    const map = leafletMap.current;
    const trail = [];

    if (map && profile.points.length >= 2) {
      const bounds = L.latLngBounds(profile.points.map((p) => [p.lat, p.lon]));
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 12 });
    }

    try {
      for (let i = 0; i < profile.points.length; i++) {
        if (runIdRef.current !== myRunId) return;
        const pt = profile.points[i];
        trail.push([pt.lat, pt.lon]);

        if (map) {
          clearMapOverlays();
          const startMk = L.circleMarker(trail[0], {
            radius: 6,
            color: '#ffffff',
            weight: 2,
            fillColor: '#1F5E3B',
            fillOpacity: 1,
          }).addTo(map);
          const poly = L.polyline(trail, { color, weight: 4, opacity: 0.92 }).addTo(map);
          const mk = L.circleMarker([pt.lat, pt.lon], {
            radius: 10,
            color: '#ffffff',
            weight: 3,
            fillColor: color,
            fillOpacity: 1,
          })
            .bindPopup(
              `<b>${vehicle.bien_kiem_soat}</b> · <code>${deviceId}</code><br/>` +
                `Tuyến: <b>${profile.area}</b><br/>` +
                `Tọa độ: ${pt.lat.toFixed(4)}, ${pt.lon.toFixed(4)}<br/>` +
                `Tốc độ: <b>${pt.speed} km/h</b> · ACC: ${pt.acc ? 'BẬT' : 'TẮT'}`
            )
            .addTo(map);
          mk.openPopup();
          activeLayersRef.current = [startMk, poly, mk];
        }

        const timeStr = new Date().toLocaleTimeString();
        setLiveLog((prev) => [
          `${timeStr} · [${deviceId}] ${vehicle.bien_kiem_soat} → ${profile.area} · (${pt.lat.toFixed(4)}, ${pt.lon.toFixed(4)}) · ${pt.speed} km/h · ACC=${pt.acc ? 'BẬT' : 'TẮT'}${pt.harshBrake ? ' [PHANH GẤP]' : ''}`,
          ...prev.slice(0, 14),
        ]);

        await new Promise((r) => setTimeout(r, 850));
      }
    } finally {
      if (runIdRef.current === myRunId) {
        setTestingDeviceId(null);
      }
    }
  }

  useEffect(() => {
    if (!canViewFleetGps || !mapRef.current || leafletMap.current) return;
    const map = L.map(mapRef.current).setView([21.12, 105.98], 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    L.circle([21.1782, 106.0710], { radius: 220, color: '#1D5B9B', fillOpacity: 0.14 })
      .bindPopup('<b>Bãi đỗ xe Học viện KT&CN An ninh (T07)</b>')
      .addTo(map);
    leafletMap.current = map;

    loadActive();

    return () => {
      runIdRef.current += 1;
      map.remove();
      leafletMap.current = null;
    };
  }, []);

  if (!canViewFleetGps) {
    return (
      <div className="p-8 max-w-xl mx-auto mt-10 bg-[#FDF5F4] border border-[#E5B8B1] rounded-xl text-[#7F1D1D] space-y-2">
        <div className="font-semibold text-[16px]">Không có quyền xem bản đồ GPS toàn đội xe</div>
        <p className="text-[13px] text-[#5E6B64]">
          Theo quy định phân quyền bảo mật T07, chỉ Ban Giám đốc và Phòng 7 (Đội xe / Lãnh đạo Phòng 7) được giám sát tọa độ GPS của các xe đang thực hiện Lệnh công vụ.
        </p>
      </div>
    );
  }

  const activeVehicleIds = new Set(trips.map((t) => t.ma_xe));

  return (
    <div className="flex flex-col h-full">
      <div className="min-h-14 px-6 py-2 border-b border-[#DCE6F2] flex flex-wrap items-center justify-between gap-3 bg-white shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-[19px] font-semibold text-[#1B2420]">Bản đồ giám sát GPS/GNSS công vụ</h2>
          <span className="inline-flex items-center gap-1 text-[12px] text-[#2B7A4B] bg-[#E3EFFB] px-2.5 py-0.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Chỉ hiện 1 tuyến đang chọn · Không chồng chéo
          </span>
        </div>
        <div className="flex items-center gap-2">
          {testingDeviceId && (
            <button
              onClick={resetMapView}
              className="h-9 px-3.5 rounded-md bg-[#B84A39] hover:bg-[#9C3B2C] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Dừng {testingDeviceId}</span>
            </button>
          )}
          <button
            onClick={resetMapView}
            className="h-9 px-3 rounded-md border border-[#D5DDD9] hover:bg-[#F4F8FC] text-[12.5px] text-[#1B2420] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Làm sạch bản đồ</span>
          </button>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-5 flex-1 overflow-y-auto">
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div ref={mapRef} className="w-full h-[440px]" />
          <div className="bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg p-3.5">
            <div className="text-[12px] font-semibold text-[#2C3E35] mb-1.5 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-[#1D5B9B]" />
              <span>Luồng gói tin Thiết bị GPS/GNSS (đơn lẻ)</span>
            </div>
            {liveLog.length === 0 ? (
              <div className="text-[12px] text-[#76827B]">
                Bấm vào bất kỳ thiết bị <code>ESP32-GPS-01..16</code> ở danh sách bên phải — bản đồ sẽ tự xóa tuyến cũ và chỉ vẽ 1 hành trình sạch của đúng thiết bị đó.
              </div>
            ) : (
              <div className="space-y-1 max-h-32 overflow-y-auto font-mono text-[11.5px] text-[#1B2420]">
                {liveLog.map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Active Trips + Clickable 16 Devices */}
        <div className="flex flex-col gap-4 min-h-0">
          <div className="border border-[#DCE6F2] rounded-lg overflow-hidden bg-white">
            <div className="bg-[#EAF2FB] px-4 py-2.5 text-[13px] font-semibold text-[#2C3E35] flex items-center justify-between">
              <span>Xe đang chạy công vụ ({trips.length})</span>
              <span className="text-[11px] font-normal text-[#2B7A4B]">Bấm xem tuyến</span>
            </div>
            <div className="divide-y divide-[#EDF1EE]">
              {trips.length === 0 ? (
                <div className="p-4 text-[13px] text-[#76827B]">
                  Chưa có xe nào đang chạy công vụ.
                </div>
              ) : (
                trips.map((t) => {
                  const color = getVehicleColor(t.ma_xe);
                  return (
                    <button
                      key={t.ma_lenh}
                      type="button"
                      onClick={() => focusTrip(t)}
                      className={`w-full text-left p-3.5 text-[13px] space-y-1 cursor-pointer transition-colors ${
                        selectedOrderId === t.ma_lenh ? 'bg-[#F0F6F2]' : 'hover:bg-[#F9FBFA]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold flex items-center gap-1.5" style={{ color }}>
                          <span className="w-2.5 h-2.5 rounded-full inline-block shrink-0" style={{ background: color }} />
                          <Navigation className="w-3.5 h-3.5" />
                          {t.bien_kiem_soat} · {t.so_lenh}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#E3EFFB] text-[#164B82] font-medium flex items-center gap-1">
                          <Satellite className="w-3 h-3" />
                          {t.ma_thiet_bi_iot || 'GPS'}
                        </span>
                      </div>
                      <div className="text-[12px] text-[#5E6B64]">
                        Tài xế: {t.ten_lai_xe} · <strong className="text-[#2B7A4B]">{t.tong_km_gps} km</strong>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="border border-[#DCE6F2] rounded-lg overflow-hidden bg-white flex-1 flex flex-col min-h-0">
            <div className="bg-[#EAF2FB] px-4 py-2.5 text-[13px] font-semibold text-[#2C3E35] flex items-center justify-between shrink-0">
              <span>Thiết bị GPS/GNSS ({vehicles.length} xe)</span>
              <span className="text-[11px] font-normal text-[#2B7A4B]">Bấm từng xe để test</span>
            </div>
            <div className="divide-y divide-[#EDF1EE] overflow-y-auto max-h-[340px]">
              {vehicles.map((v) => {
                const isLive = activeVehicleIds.has(v.ma_xe);
                const isTesting = testingDeviceId === v.ma_thiet_bi_iot;
                const profile = getDeviceTestProfile(v);
                return (
                  <button
                    key={v.ma_xe}
                    type="button"
                    onClick={() => testSingleDevice(v)}
                    className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px] cursor-pointer transition-colors ${
                      isTesting ? 'bg-[#E3EFFB]' : 'hover:bg-[#F4F8FC]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1B2420] truncate">
                        {v.bien_kiem_soat} <span className="font-normal text-[#5E6B64]">· {v.loai_xe}</span>
                      </div>
                      <div className="text-[11.5px] font-mono text-[#1D5B9B] flex items-center gap-1 mt-0.5">
                        <Cpu className="w-3 h-3 shrink-0" />
                        <span>{v.ma_thiet_bi_iot || 'Chưa gắn'}</span>
                      </div>
                      <div className="text-[11px] text-[#76827B] truncate mt-0.5">{profile.area}</div>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                        isTesting
                          ? 'bg-[#1D5B9B] text-white'
                          : isLive
                          ? 'bg-[#E3EFFB] text-[#164B82]'
                          : 'bg-[#F3F5F4] text-[#2C3E35] border border-[#D4E3F3]'
                      }`}
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>{isTesting ? 'Đang chạy' : 'Kiểm thử'}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
