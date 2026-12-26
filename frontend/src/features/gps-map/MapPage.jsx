import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Radio, Play, ShieldCheck, Cpu, Navigation } from 'lucide-react';
import { apiFetch } from '../../shared/api';

const SIM_POINTS = [
  { lat: 21.0950, lon: 105.9210, speed: 56, acc: 1 },
  { lat: 21.0760, lon: 105.8620, speed: 64, acc: 1 },
  { lat: 21.0550, lon: 105.7850, speed: 24, acc: 1, harshBrake: 1 },
  { lat: 21.0462, lon: 105.7830, speed: 0, acc: 0 },
  { lat: 21.0820, lon: 105.8840, speed: 58, acc: 1 },
  { lat: 21.1350, lon: 105.9820, speed: 52, acc: 1 },
  { lat: 21.1782, lon: 106.0710, speed: 0, acc: 0 },
];

export default function MapPage() {
  const mapRef = useRef(null);
  const leafletMap = useRef(null);
  const layersRef = useRef({});
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [liveLog, setLiveLog] = useState([]);
  const [simRunning, setSimRunning] = useState(false);

  async function loadActive() {
    const [activeData, vehData] = await Promise.all([
      apiFetch('/gps/active'),
      apiFetch('/vehicles'),
    ]);
    setTrips(activeData);
    setVehicles(vehData);
    renderMapLayers(activeData);
  }

  function renderMapLayers(activeTrips) {
    const map = leafletMap.current;
    if (!map) return;
    Object.values(layersRef.current).forEach((l) => map.removeLayer(l));
    layersRef.current = {};

    activeTrips.forEach((t) => {
      if (!t.points || t.points.length === 0) return;
      const latlngs = t.points.map((p) => [p.lat, p.lon]);
      const poly = L.polyline(latlngs, { color: '#275D3E', weight: 4 }).addTo(map);
      const last = t.points[t.points.length - 1];
      const marker = L.circleMarker([last.lat, last.lon], {
        radius: 9,
        color: '#ffffff',
        weight: 2.5,
        fillColor: last.acc ? '#275D3E' : '#9A6B16',
        fillOpacity: 1,
      })
        .bindPopup(
          `<b>${t.bien_kiem_soat}</b> (${t.so_lenh})<br/>Lái xe: ${t.ten_lai_xe}<br/>Tốc độ: ${last.speed} km/h · Tổng: ${t.tong_km_gps} km`
        )
        .addTo(map);
      layersRef.current[`poly_${t.ma_lenh}`] = poly;
      layersRef.current[`mk_${t.ma_lenh}`] = marker;
    });
  }

  function focusTrip(t) {
    setSelectedOrderId(t.ma_lenh);
    const map = leafletMap.current;
    if (!map || !t.points?.length) return;
    const last = t.points[t.points.length - 1];
    map.setView([last.lat, last.lon], 13, { animate: true });
    const mk = layersRef.current[`mk_${t.ma_lenh}`];
    if (mk) mk.openPopup();
  }

  useEffect(() => {
    if (!mapRef.current || leafletMap.current) return;
    const map = L.map(mapRef.current).setView([21.12, 105.95], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    L.circle([21.1782, 106.0710], { radius: 220, color: '#275D3E', fillOpacity: 0.14 })
      .bindPopup('<b>Bãi đỗ xe Học viện KT&CN An ninh (T07)</b>')
      .addTo(map);
    leafletMap.current = map;

    loadActive();

    return () => {
      map.remove();
      leafletMap.current = null;
    };
  }, []);

  async function runQuickSim() {
    setSimRunning(true);
    try {
      for (const pt of SIM_POINTS) {
        const pkt = await apiFetch('/gps/ingest', {
          method: 'POST',
          body: JSON.stringify({ deviceId: 'ESP32-GPS-01', ...pt }),
        });
        if (pkt?.orderCode) {
          setLiveLog((prev) => [
            `${new Date().toLocaleTimeString()} · ${pkt.plate} (${pkt.orderCode}): ${pkt.speed} km/h · ACC=${pkt.acc ? 'BẬT' : 'TẮT'} · ${pkt.totalKm} km${pkt.harshBrake ? ' [PHANH GẤP]' : ''}${pkt.eventNote ? ` [${pkt.eventNote}]` : ''}`,
            ...prev.slice(0, 12),
          ]);
        }
        await loadActive();
        await new Promise((r) => setTimeout(r, 700));
      }
    } finally {
      setSimRunning(false);
    }
  }

  const activeVehicleIds = new Set(trips.map((t) => t.ma_xe));

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-6 border-b border-[#E2E7E4] flex items-center justify-between bg-white shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="text-[19px] font-semibold text-[#1B2420]">Bản đồ giám sát GPS công vụ</h2>
          <span className="inline-flex items-center gap-1 text-[12px] text-[#2B7A4B] bg-[#E3EDE7] px-2.5 py-0.5 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            Chỉ mở định vị khi có Lệnh đang chạy
          </span>
        </div>
        <button
          onClick={runQuickSim}
          disabled={simRunning}
          className="h-9 px-3.5 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
        >
          <Play className="w-3.5 h-3.5" />
          <span>{simRunning ? 'Đang chạy giả lập GPS...' : 'Chạy tiếp hành trình (80A-012.34)'}</span>
        </button>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-5 flex-1 overflow-y-auto">
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div ref={mapRef} className="w-full h-[440px]" />
          <div className="bg-[#F7F9F8] border border-[#E2E7E4] rounded-lg p-3.5">
            <div className="text-[12px] font-semibold text-[#2C3E35] mb-1.5 flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-[#275D3E]" />
              <span>Luồng gói tin Thiết bị GPS thời gian thực</span>
            </div>
            {liveLog.length === 0 ? (
              <div className="text-[12px] text-[#76827B]">
                Đang hiển thị tuyến hành trình của <strong>{trips.length}</strong> xe đang làm nhiệm vụ. Bấm nút{' '}
                <strong>Chạy tiếp hành trình</strong> ở góc trên để xem xe di chuyển trực tiếp.
              </div>
            ) : (
              <div className="space-y-1 max-h-28 overflow-y-auto font-mono text-[11.5px] text-[#1B2420]">
                {liveLog.map((l, i) => (
                  <div key={i}>{l}</div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Active Trips + All 16 Vehicle GPS Statuses */}
        <div className="flex flex-col gap-4 min-h-0">
          <div className="border border-[#E2E7E4] rounded-lg overflow-hidden bg-white">
            <div className="bg-[#EBF1ED] px-4 py-2.5 text-[13px] font-semibold text-[#2C3E35] flex items-center justify-between">
              <span>Xe đang chạy công vụ ({trips.length})</span>
              <span className="text-[11px] font-normal text-[#2B7A4B]">Bấm để định vị</span>
            </div>
            <div className="divide-y divide-[#EDF1EE]">
              {trips.length === 0 ? (
                <div className="p-4 text-[13px] text-[#76827B]">
                  Chưa có xe nào đang chạy công vụ. Các xe ngoài giờ được ẩn tọa độ.
                </div>
              ) : (
                trips.map((t) => (
                  <button
                    key={t.ma_lenh}
                    type="button"
                    onClick={() => focusTrip(t)}
                    className={`w-full text-left p-3.5 text-[13px] space-y-1 cursor-pointer transition-colors ${
                      selectedOrderId === t.ma_lenh ? 'bg-[#F0F6F2]' : 'hover:bg-[#F9FBFA]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#1F4E34] flex items-center gap-1.5">
                        <Navigation className="w-3.5 h-3.5" />
                        {t.bien_kiem_soat} · {t.so_lenh}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#E3EDE7] text-[#1F4E34] font-medium">
                        Đang phát GPS
                      </span>
                    </div>
                    <div className="text-[#1B2420] text-[12.5px] line-clamp-1">{t.noi_dung_cong_tac}</div>
                    <div className="text-[12px] text-[#5E6B64]">
                      Tài xế: {t.ten_lai_xe} · <strong className="text-[#2B7A4B]">{t.tong_km_gps} km</strong> ({t.points.length} điểm)
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="border border-[#E2E7E4] rounded-lg overflow-hidden bg-white flex-1 flex flex-col min-h-0">
            <div className="bg-[#EBF1ED] px-4 py-2.5 text-[13px] font-semibold text-[#2C3E35] shrink-0">
              Trạng thái Thiết bị GPS toàn đội ({vehicles.length} xe)
            </div>
            <div className="divide-y divide-[#EDF1EE] overflow-y-auto max-h-[300px]">
              {vehicles.map((v) => {
                const isLive = activeVehicleIds.has(v.ma_xe);
                const trip = trips.find((t) => t.ma_xe === v.ma_xe);
                return (
                  <div
                    key={v.ma_xe}
                    onClick={() => trip && focusTrip(trip)}
                    className={`px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px] ${
                      trip ? 'cursor-pointer hover:bg-[#F0F6F2]' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1B2420] truncate">
                        {v.bien_kiem_soat} <span className="font-normal text-[#5E6B64]">· {v.loai_xe}</span>
                      </div>
                      <div className="text-[11.5px] font-mono text-[#5E6B64] flex items-center gap-1 mt-0.5">
                        <Cpu className="w-3 h-3" />
                        <span>{v.ma_thiet_bi_iot || 'Chưa gắn'}</span>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-medium shrink-0 px-2 py-0.5 rounded-full ${
                        isLive
                          ? 'bg-[#E3EDE7] text-[#1F4E34]'
                          : v.trang_thai === 'BAO_DUONG'
                          ? 'bg-[#FFFDF5] text-[#9A6B16] border border-[#E8DFC8]'
                          : 'bg-[#F3F5F4] text-[#5E6B64]'
                      }`}
                    >
                      {isLive ? 'Mở GPS' : v.trang_thai === 'BAO_DUONG' ? 'Bảo dưỡng' : 'Tại bãi (Ẩn)'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
