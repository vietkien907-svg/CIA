import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Sparkles,
  Lock,
  Printer,
  FileDown,
  LogOut as GateOut,
  LogIn as GateIn,
  RefreshCw,
  Wrench,
  CheckCircle2,
  UserCheck,
} from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { StatusText } from '../../shared/StatusBadge';
import { printVehicleOrderForm, downloadVehicleOrderWord } from '../../shared/printOrderForm';
import { MobileAccordionCard } from '../../shared/MobileAccordionCard';
import DailyScheduleBoard from './DailyScheduleBoard';

const VEHICLE_CLASSES = [
  { id: 'ALL', label: 'Tất cả loại xe' },
  { id: '4', label: 'Xe 4 chỗ' },
  { id: '7', label: 'Xe 7 chỗ' },
  { id: '29', label: 'Xe 29 chỗ' },
  { id: '45', label: 'Xe 45 chỗ' },
  { id: '6', label: 'Xe thùng đặc chủng' },
  { id: '5', label: 'Xe cứu thương' },
];

export default function DispatchPage({ initialTab }) {
  const [tab, setTab] = useState(initialTab || 'dispatch');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [requests, setRequests] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [selectedReq, setSelectedReq] = useState(null);
  const [suggestions, setSuggestions] = useState({ vehicles: [], drivers: [], bufferedEnd: '' });
  const [maXe, setMaXe] = useState('');
  const [maLaiXe, setMaLaiXe] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [reassignOrder, setReassignOrder] = useState(null);
  const [reassignDriverId, setReassignDriverId] = useState('');
  const [reassignVehicleId, setReassignVehicleId] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    const [reqs, asgns, vehs, drvs] = await Promise.all([
      apiFetch('/requests'),
      apiFetch('/assignments'),
      apiFetch('/vehicles'),
      apiFetch('/drivers'),
    ]);
    const readyReqs = reqs.filter((r) => ['DA_DUYET_CHO_XEP', 'CHO_LD_PHONG_7', 'DA_BAN_HANH'].includes(r.trang_thai));
    setRequests(readyReqs);
    setAssignments(asgns);
    setVehicles(vehs);
    setDrivers(drvs);
    if (!selectedReq && readyReqs.length > 0) {
      selectRequest(readyReqs[0]);
    }
  }

  async function selectRequest(r) {
    setSelectedReq(r);
    setMsg('');
    setErr('');
    const sug = await apiFetch(
      `/dispatch/suggest?seats=${r.so_cho}&start=${encodeURIComponent(r.tg_di_du_kien)}&end=${encodeURIComponent(r.tg_ve_du_kien)}`
    );
    setSuggestions(sug);
    setMaXe(sug.vehicles[0]?.ma_xe || '');
    setMaLaiXe(sug.drivers[0]?.ma_lai_xe || '');
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAssign(e) {
    e.preventDefault();
    if (!selectedReq || !maXe || !maLaiXe) return;
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch('/assignments', {
        method: 'POST',
        body: JSON.stringify({ maPhieu: selectedReq.ma_phieu, maXe: Number(maXe), maLaiXe: Number(maLaiXe) }),
      });
      setMsg(`Đã xếp xe & khóa lịch tạm ${res.so_lenh} (tới ${res.khung_gio_ket_thuc}), chuyển lên Lãnh đạo Phòng 7 duyệt ký ban hành.`);
      await load();
      await selectRequest(selectedReq);
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleGateAction(order, action) {
    setMsg('');
    setErr('');
    try {
      await apiFetch(`/assignments/${order.ma_lenh}/action`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      setMsg(
        action === 'START'
          ? `Đã XUẤT XE ${order.bien_kiem_soat} (${order.so_lenh}) ra cổng và mở giám sát GPS.`
          : `Đã NHẬP BÃI xe ${order.bien_kiem_soat} (${order.so_lenh}), chốt chuyến và trả xe về trạng thái Sẵn sàng.`
      );
      await load();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleToggleVehicleStatus(v, nextStatus) {
    setMsg('');
    setErr('');
    try {
      await apiFetch(`/vehicles/${v.ma_xe}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ trangThai: nextStatus }),
      });
      setMsg(`Đã cập nhật trạng thái xe ${v.bien_kiem_soat} → ${nextStatus === 'SAN_SANG' ? 'Sẵn sàng' : 'Đang bảo dưỡng'}.`);
      await load();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleReassignSubmit(e) {
    e.preventDefault();
    if (!reassignOrder) return;
    setMsg('');
    setErr('');
    try {
      await apiFetch(`/assignments/${reassignOrder.ma_lenh}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify({ maXe: Number(reassignVehicleId), maLaiXe: Number(reassignDriverId) }),
      });
      setMsg(`Đã cập nhật phân công xe / tài xế cho lệnh ${reassignOrder.so_lenh}.`);
      setReassignOrder(null);
      await load();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  // Trạng thái thực tế từng xe: Sẵn sàng / Đang chạy / Đang khóa lịch / Bảo dưỡng
  const enrichedVehicles = useMemo(() => {
    return vehicles.map((v) => {
      const runningOrder = assignments.find((a) => a.ma_xe === v.ma_xe && a.trang_thai === 'DANG_THUC_HIEN');
      const bookedOrder = assignments.find(
        (a) => a.ma_xe === v.ma_xe && ['DA_BAN_HANH', 'CHO_LD_PHONG_7'].includes(a.trang_thai)
      );
      let liveState = v.trang_thai;
      if (runningOrder) liveState = 'DANG_CHAY';
      else if (v.trang_thai === 'BAO_DUONG') liveState = 'BAO_DUONG';
      else if (bookedOrder) liveState = 'DANG_BAN_LICH';
      return { ...v, liveState, activeOrder: runningOrder || bookedOrder || null };
    });
  }, [vehicles, assignments]);

  const filteredVehicles = useMemo(() => {
    return enrichedVehicles.filter((v) => {
      if (classFilter !== 'ALL' && String(v.so_cho) !== classFilter) return false;
      if (statusFilter !== 'ALL' && v.liveState !== statusFilter) return false;
      return true;
    });
  }, [enrichedVehicles, classFilter, statusFilter]);

  const fleetCounts = useMemo(
    () => ({
      ready: enrichedVehicles.filter((v) => v.liveState === 'SAN_SANG').length,
      running: enrichedVehicles.filter((v) => v.liveState === 'DANG_CHAY').length,
      booked: enrichedVehicles.filter((v) => v.liveState === 'DANG_BAN_LICH').length,
      maint: enrichedVehicles.filter((v) => v.liveState === 'BAO_DUONG').length,
    }),
    [enrichedVehicles]
  );

  const tabs = [
    { id: 'schedule', label: 'Lịch xe hằng ngày' },
    { id: 'dispatch', label: `Điều xe, Xuất xe & Phân công (${assignments.length})` },
    { id: 'fleet', label: `Kiểm tra tình trạng xe (${vehicles.length})` },
    { id: 'drivers', label: `Phân công tài xế (${drivers.length})` },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-6 border-b border-[#E2E7E4] flex items-center justify-between bg-white shrink-0">
        <h2 className="text-[19px] font-semibold text-[#1B2420]">Điều phối, Kiểm tra & Xuất xe (Đội xe · Phòng 7)</h2>
        <button
          onClick={load}
          className="h-9 px-3 rounded-md border border-[#D5DDD9] bg-white hover:bg-[#F7F9F8] text-[13px] text-[#1B2420] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Horizontal underline tabs */}
      <div className="px-6 border-b border-[#E2E7E4] flex gap-6 bg-white shrink-0 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`py-3 text-[13.5px] border-b-2 whitespace-nowrap cursor-pointer ${
              tab === t.id
                ? 'border-[#275D3E] text-[#1F4E34] font-semibold'
                : 'border-transparent text-[#5E6B64] hover:text-[#1B2420]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6 space-y-5 overflow-y-auto">
        {msg && <div className="bg-[#F4F8F5] border border-[#B7D3C2] text-[#1F4E34] px-4 py-2.5 rounded-lg text-[13px]">{msg}</div>}
        {err && <div className="bg-[#FDF5F4] border border-[#E5B8B1] text-[#B84A39] px-4 py-2.5 rounded-lg text-[13px]">{err}</div>}

        {/* 4 Live Fleet Status Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Xe sẵn sàng</span>
            <span className="text-[16px] font-semibold text-[#2B7A4B]">{fleetCounts.ready}</span>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Đang chạy công tác</span>
            <span className="text-[16px] font-semibold text-[#1F4E34]">{fleetCounts.running}</span>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Đang khóa lịch / Chờ xuất</span>
            <span className="text-[16px] font-semibold text-[#9A6B16]">{fleetCounts.booked}</span>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Đang bảo dưỡng</span>
            <span className="text-[16px] font-semibold text-[#B84A39]">{fleetCounts.maint}</span>
          </div>
        </div>

        {/* TAB 0: Lịch xe hằng ngày & Cảnh báo trễ chuyến / BD-ĐK / Nhắc tài xế */}
        {tab === 'schedule' && (
          <DailyScheduleBoard vehicles={vehicles} assignments={assignments} drivers={drivers} />
        )}

        {/* TAB 1: Điều xe, Xuất xe & Phân công tài xế */}
        {tab === 'dispatch' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Left: Requests approved by Ban Giam doc */}
              <div className="border border-[#E2E7E4] rounded-lg overflow-hidden bg-white">
                <div className="bg-[#EBF1ED] px-4 py-2.5 text-[13px] font-semibold text-[#2C3E35]">
                  Phiếu đã được Ban Giám đốc ký duyệt ({requests.length})
                </div>
                <div className="divide-y divide-[#EDF1EE] max-h-[340px] overflow-y-auto">
                  {requests.length === 0 ? (
                    <div className="p-5 text-[13px] text-[#76827B]">Chưa có phiếu nào chờ xếp xe.</div>
                  ) : (
                    requests.map((r) => (
                      <div
                        key={r.ma_phieu}
                        onClick={() => selectRequest(r)}
                        className={`p-4 cursor-pointer text-[13px] ${
                          selectedReq?.ma_phieu === r.ma_phieu ? 'bg-[#F0F6F2]' : 'hover:bg-[#F9FBFA]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-[#1F4E34]">{r.so_phieu} · {r.ten_don_vi}</strong>
                          <StatusText status={r.trang_thai} />
                        </div>
                        <div className="mt-1 text-[#1B2420]">{r.noi_dung_cong_tac}</div>
                        <div className="mt-1 text-[12px] text-[#5E6B64]">
                          {r.so_xe} xe · {r.so_cho} chỗ · {r.tg_di_du_kien} → {r.tg_ve_du_kien}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right: Suggestion + Lock Form */}
              <form onSubmit={handleAssign} className="bg-white border border-[#DCE3DF] rounded-lg p-5 space-y-4">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1F4E34]">
                  <Sparkles className="w-4 h-4" />
                  <span>Gợi ý xe & tài xế rảnh (chống trùng lịch + 30p đệm)</span>
                </div>

                {!selectedReq ? (
                  <div className="text-[13px] text-[#76827B]">Chọn một phiếu bên trái để điều xe.</div>
                ) : (
                  <>
                    <div className="bg-[#F7F9F8] border border-[#E2E7E4] rounded-md p-3 text-[13px]">
                      <div><strong>{selectedReq.so_phieu}:</strong> {selectedReq.noi_dung_cong_tac}</div>
                      <div className="text-[12px] text-[#5E6B64] mt-1">
                        Khung giờ khóa cứng: <strong>{selectedReq.tg_di_du_kien} → {suggestions.bufferedEnd || selectedReq.tg_ve_du_kien}</strong>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[12px] text-[#5E6B64] mb-1">
                        Chọn phương tiện khả dụng ({suggestions.vehicles.length} xe rảnh)
                      </label>
                      <select
                        value={maXe}
                        onChange={(e) => setMaXe(e.target.value)}
                        required
                        className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px] bg-white"
                      >
                        <option value="">-- Chọn xe --</option>
                        {suggestions.vehicles.map((v) => (
                          <option key={v.ma_xe} value={v.ma_xe}>
                            {v.bien_kiem_soat} · {v.loai_xe} ({v.so_cho} chỗ · {Number(v.so_km_hien_tai).toLocaleString('vi-VN')} km)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[12px] text-[#5E6B64] mb-1">
                        Phân công tài xế khả dụng ({suggestions.drivers.length} tài xế rảnh)
                      </label>
                      <select
                        value={maLaiXe}
                        onChange={(e) => setMaLaiXe(e.target.value)}
                        required
                        className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px] bg-white"
                      >
                        <option value="">-- Chọn tài xế --</option>
                        {suggestions.drivers.map((d) => (
                          <option key={d.ma_lai_xe} value={d.ma_lai_xe}>
                            {d.ho_ten} (Hạng {d.hang_gplx} · {d.so_dien_thoai})
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="submit"
                      className="w-full h-10 bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium rounded-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Lock className="w-4 h-4" />
                      <span>Xếp xe, khóa lịch & Trình Lãnh đạo Phòng 7 duyệt</span>
                    </button>
                  </>
                )}
              </form>
            </div>

            {/* Inline Reassign Driver / Vehicle Form */}
            {reassignOrder && (
              <form
                onSubmit={handleReassignSubmit}
                className="bg-[#FFFDF7] border border-[#E8DFC8] rounded-lg p-4 flex flex-wrap items-end gap-3 text-[13px]"
              >
                <div className="font-semibold text-[#9A6B16] w-full">
                  Đổi phân công xe / tài xế cho lệnh {reassignOrder.so_lenh}
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Phương tiện</label>
                  <select
                    value={reassignVehicleId}
                    onChange={(e) => setReassignVehicleId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] bg-white"
                  >
                    {vehicles
                      .filter((v) => v.trang_thai !== 'BAO_DUONG')
                      .map((v) => (
                        <option key={v.ma_xe} value={v.ma_xe}>
                          {v.bien_kiem_soat} · {v.loai_xe}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Tài xế</label>
                  <select
                    value={reassignDriverId}
                    onChange={(e) => setReassignDriverId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] bg-white"
                  >
                    {drivers.map((d) => (
                      <option key={d.ma_lai_xe} value={d.ma_lai_xe}>
                        {d.ho_ten} (Hạng {d.hang_gplx})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => setReassignOrder(null)}
                  className="h-9 px-3 rounded-md border border-[#D5DDD9] bg-white cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white font-medium cursor-pointer"
                >
                  Lưu phân công
                </button>
              </form>
            )}

            {/* Issued / Active Orders Table with Xuất xe / Nhập bãi / Đổi tài xế */}
            <div>
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1B2420] mb-3">
                <CalendarClock className="w-4 h-4 text-[#1F4E34]" />
                <span>Bảng điều độ & Xuất / Nhập bãi Lệnh điều xe</span>
              </div>
              <div className="md:hidden space-y-2.5">
                {assignments.map((a, idx) => (
                  <MobileAccordionCard
                    key={a.ma_lenh}
                    defaultOpen={idx === 0}
                    title={`${a.so_lenh} · ${a.bien_kiem_soat}`}
                    badge={<StatusText status={a.trang_thai} />}
                    subtitle={`${a.loai_xe} · TX: ${a.ten_lai_xe}`}
                    fields={[
                      { label: 'Xe phân công', value: `${a.bien_kiem_soat} (${a.loai_xe})`, highlight: true },
                      { label: 'Tài xế', value: a.ten_lai_xe },
                      { label: 'Khung giờ khóa', value: `${a.khung_gio_bat_dau} → ${a.khung_gio_ket_thuc}`, span2: true },
                      { label: 'Quãng đường GPS', value: `${a.tong_km_gps} km`, highlight: true },
                      { label: 'Trạng thái', value: <StatusText status={a.trang_thai} /> },
                    ]}
                    actions={
                      <>
                        {a.trang_thai === 'DA_BAN_HANH' && (
                          <button
                            onClick={() => handleGateAction(a, 'START')}
                            className="h-9 px-3 rounded-xl bg-[#275D3E] text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <GateOut className="w-3.5 h-3.5" />
                            <span>Xuất xe</span>
                          </button>
                        )}
                        {a.trang_thai === 'DANG_THUC_HIEN' && (
                          <button
                            onClick={() => handleGateAction(a, 'FINISH')}
                            className="h-9 px-3 rounded-xl bg-[#B84A39] text-white text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <GateIn className="w-3.5 h-3.5" />
                            <span>Nhập bãi</span>
                          </button>
                        )}
                        {['CHO_LD_PHONG_7', 'DA_BAN_HANH'].includes(a.trang_thai) && (
                          <button
                            onClick={() => {
                              setReassignOrder(a);
                              setReassignVehicleId(String(a.ma_xe));
                              setReassignDriverId(String(a.ma_lai_xe));
                            }}
                            className="h-9 px-3 rounded-xl border border-[#D5DDD9] bg-white text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>Đổi xe/TX</span>
                          </button>
                        )}
                        <button
                          onClick={() => {
                            const req = requests.find((r) => r.ma_phieu === a.ma_phieu) || a;
                            printVehicleOrderForm(req, a);
                          }}
                          className="h-9 px-3 rounded-xl border border-[#D5DDD9] bg-white text-[12.5px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>In mẫu</span>
                        </button>
                        <button
                          onClick={() => {
                            const req = requests.find((r) => r.ma_phieu === a.ma_phieu) || a;
                            downloadVehicleOrderWord(req, a);
                          }}
                          className="h-9 px-3 rounded-xl border border-[#275D3E] text-[#1F4E34] bg-white text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>Word</span>
                        </button>
                      </>
                    }
                  />
                ))}
              </div>
              <div className="hidden md:block border border-[#E2E7E4] rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                      <th className="py-2.5 px-4">Số lệnh</th>
                      <th className="py-2.5 px-4">Xe · Tài xế</th>
                      <th className="py-2.5 px-4">Khung giờ khóa</th>
                      <th className="py-2.5 px-4">Km GPS</th>
                      <th className="py-2.5 px-4">Trạng thái</th>
                      <th className="py-2.5 px-4 text-right">Xuất xe / Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1EE] bg-white">
                    {assignments.map((a) => (
                      <tr key={a.ma_lenh} className="hover:bg-[#F9FBFA]">
                        <td className="py-3 px-4 font-semibold text-[#1F4E34]">{a.so_lenh}</td>
                        <td className="py-3 px-4">
                          <strong>{a.bien_kiem_soat}</strong> ({a.loai_xe})
                          <div className="text-[12px] text-[#5E6B64]">{a.ten_lai_xe}</div>
                        </td>
                        <td className="py-3 px-4 text-[#5E6B64] whitespace-nowrap">
                          {a.khung_gio_bat_dau} → {a.khung_gio_ket_thuc}
                        </td>
                        <td className="py-3 px-4 font-semibold">{a.tong_km_gps} km</td>
                        <td className="py-3 px-4"><StatusText status={a.trang_thai} /></td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {a.trang_thai === 'DA_BAN_HANH' && (
                              <button
                                onClick={() => handleGateAction(a, 'START')}
                                className="h-8 px-2.5 rounded bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <GateOut className="w-3.5 h-3.5" />
                                <span>Xuất xe</span>
                              </button>
                            )}
                            {a.trang_thai === 'DANG_THUC_HIEN' && (
                              <button
                                onClick={() => handleGateAction(a, 'FINISH')}
                                className="h-8 px-2.5 rounded bg-[#B84A39] hover:bg-[#9C3B2C] text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <GateIn className="w-3.5 h-3.5" />
                                <span>Nhập bãi</span>
                              </button>
                            )}
                            {['CHO_LD_PHONG_7', 'DA_BAN_HANH'].includes(a.trang_thai) && (
                              <button
                                onClick={() => {
                                  setReassignOrder(a);
                                  setReassignVehicleId(String(a.ma_xe));
                                  setReassignDriverId(String(a.ma_lai_xe));
                                }}
                                className="h-8 px-2.5 rounded border border-[#D5DDD9] hover:bg-[#F7F9F8] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Đổi xe/TX</span>
                              </button>
                            )}
                            <button
                              onClick={() => {
                                const req = requests.find((r) => r.ma_phieu === a.ma_phieu) || a;
                                printVehicleOrderForm(req, a);
                              }}
                              className="h-8 px-2.5 rounded border border-[#D5DDD9] hover:bg-[#F7F9F8] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>In mẫu</span>
                            </button>
                            <button
                              onClick={() => {
                                const req = requests.find((r) => r.ma_phieu === a.ma_phieu) || a;
                                downloadVehicleOrderWord(req, a);
                              }}
                              className="h-8 px-2.5 rounded border border-[#275D3E] text-[#1F4E34] hover:bg-[#F4F8F5] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <FileDown className="w-3.5 h-3.5" />
                              <span>Word</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Kiểm tra tình trạng 16 xe theo từng chủng loại */}
        {tab === 'fleet' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Lọc theo chủng loại xe</label>
                <select
                  value={classFilter}
                  onChange={(e) => setClassFilter(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px]"
                >
                  {VEHICLE_CLASSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Lọc theo trạng thái hoạt động</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px]"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="SAN_SANG">Sẵn sàng tại bãi</option>
                  <option value="DANG_CHAY">Đang chạy công tác</option>
                  <option value="DANG_BAN_LICH">Đang khóa lịch / Chờ xuất</option>
                  <option value="BAO_DUONG">Đang bảo dưỡng</option>
                </select>
              </div>
            </div>

            <div className="md:hidden space-y-2.5">
              {filteredVehicles.map((v, idx) => (
                <MobileAccordionCard
                  key={v.ma_xe}
                  defaultOpen={idx === 0}
                  title={v.bien_kiem_soat}
                  badge={
                    v.liveState === 'DANG_BAN_LICH' ? (
                      <span className="text-[12px] text-[#9A6B16] font-semibold">Khóa lịch</span>
                    ) : (
                      <StatusText status={v.liveState} note={v.che_do_ky_thuat} />
                    )
                  }
                  subtitle={`${v.loai_xe} · ${v.so_cho} chỗ`}
                  fields={[
                    { label: 'Chủng loại', value: `${v.loai_xe} · ${v.so_cho} chỗ` },
                    { label: 'ODO hiện tại', value: `${Number(v.so_km_hien_tai || 0).toLocaleString('vi-VN')} km`, highlight: true },
                    { label: 'Hạn đăng kiểm', value: v.han_dang_kiem || '—' },
                    {
                      label: 'Trạng thái',
                      value: v.liveState === 'DANG_BAN_LICH' ? 'Đang khóa lịch / Chờ xuất' : <StatusText status={v.liveState} note={v.che_do_ky_thuat} />,
                    },
                    {
                      label: 'Lịch / Chuyến đang gắn',
                      value: v.activeOrder
                        ? `${v.activeOrder.so_lenh} · ${v.activeOrder.ten_lai_xe} (${v.activeOrder.khung_gio_bat_dau} → ${v.activeOrder.khung_gio_ket_thuc})`
                        : 'Trống lịch',
                      span2: true,
                    },
                  ]}
                  actions={
                    v.liveState !== 'DANG_CHAY' &&
                    (v.trang_thai === 'BAO_DUONG' ? (
                      <button
                        onClick={() => handleToggleVehicleStatus(v, 'SAN_SANG')}
                        className="h-9 px-3 rounded-xl border border-[#B7D3C2] bg-[#E3EDE7] text-[#1F4E34] text-[12.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Đưa vào sẵn sàng</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => handleToggleVehicleStatus(v, 'BAO_DUONG')}
                        className="h-9 px-3 rounded-xl border border-[#D5DDD9] bg-white text-[#9A6B16] text-[12.5px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Chuyển bảo dưỡng</span>
                      </button>
                    ))
                  }
                />
              ))}
            </div>
            <div className="hidden md:block border border-[#E2E7E4] rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                    <th className="py-2.5 px-4">Biển kiểm soát · Chủng loại</th>
                    <th className="py-2.5 px-4 text-right">ODO hiện tại</th>
                    <th className="py-2.5 px-4">Hạn đăng kiểm</th>
                    <th className="py-2.5 px-4">Trạng thái hiện tại</th>
                    <th className="py-2.5 px-4">Lịch / Chuyến đang gắn</th>
                    <th className="py-2.5 px-4 text-right">Kiểm tra kỹ thuật</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {filteredVehicles.map((v) => (
                    <tr key={v.ma_xe} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#1F4E34]">{v.bien_kiem_soat}</div>
                        <div className="text-[12px] text-[#5E6B64]">{v.loai_xe} · {v.so_cho} chỗ</div>
                      </td>
                      <td className="py-3 px-4 text-right font-medium">
                        {Number(v.so_km_hien_tai || 0).toLocaleString('vi-VN')} km
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{v.han_dang_kiem}</td>
                      <td className="py-3 px-4">
                        {v.liveState === 'DANG_BAN_LICH' ? (
                          <span className="text-[#9A6B16] font-medium">Đang khóa lịch / Chờ xuất</span>
                        ) : (
                          <StatusText status={v.liveState} note={v.che_do_ky_thuat} />
                        )}
                      </td>
                      <td className="py-3 px-4 text-[12px] text-[#5E6B64]">
                        {v.activeOrder ? (
                          <div>
                            <strong className="text-[#1B2420]">{v.activeOrder.so_lenh}</strong> · {v.activeOrder.ten_lai_xe}
                            <div>{v.activeOrder.khung_gio_bat_dau} → {v.activeOrder.khung_gio_ket_thuc}</div>
                          </div>
                        ) : (
                          'Trống lịch'
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {v.liveState === 'DANG_CHAY' ? (
                          <span className="text-[12px] text-[#1F4E34]">Đang ngoài đường</span>
                        ) : v.trang_thai === 'BAO_DUONG' ? (
                          <button
                            onClick={() => handleToggleVehicleStatus(v, 'SAN_SANG')}
                            className="h-8 px-2.5 rounded border border-[#B7D3C2] bg-[#E3EDE7] text-[#1F4E34] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đưa vào sẵn sàng</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleVehicleStatus(v, 'BAO_DUONG')}
                            className="h-8 px-2.5 rounded border border-[#D5DDD9] hover:bg-[#FFFDF7] text-[#9A6B16] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                            <span>Chuyển bảo dưỡng</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Tình trạng & Phân công tài xế */}
        {tab === 'drivers' && (
          <>
            <div className="md:hidden space-y-2.5">
              {drivers.map((d, idx) => {
                const busyOrder = assignments.find(
                  (a) => a.ma_lai_xe === d.ma_lai_xe && ['CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(a.trang_thai)
                );
                return (
                  <MobileAccordionCard
                    key={d.ma_lai_xe}
                    defaultOpen={idx === 0}
                    title={d.ho_ten}
                    badge={
                      busyOrder?.trang_thai === 'DANG_THUC_HIEN' ? (
                        <span className="text-[12px] text-[#1F4E34] font-bold">Đang chạy</span>
                      ) : busyOrder ? (
                        <span className="text-[12px] text-[#9A6B16] font-semibold">Đã có lịch</span>
                      ) : (
                        <span className="text-[12px] text-[#2B7A4B] font-semibold">Sẵn sàng</span>
                      )
                    }
                    subtitle={`SĐT: ${d.so_dien_thoai} · Hạng ${d.hang_gplx}`}
                    fields={[
                      { label: 'Số điện thoại', value: d.so_dien_thoai, highlight: true },
                      { label: 'GPLX & Hạn', value: `Hạng ${d.hang_gplx} · ${d.han_gplx}` },
                      {
                        label: 'Chuyến đang phân công',
                        value: busyOrder
                          ? `${busyOrder.bien_kiem_soat} (${busyOrder.so_lenh}) · ${busyOrder.khung_gio_bat_dau} → ${busyOrder.khung_gio_ket_thuc}`
                          : 'Chưa có chuyến',
                        span2: true,
                      },
                    ]}
                  />
                );
              })}
            </div>
            <div className="hidden md:block border border-[#E2E7E4] rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                  <th className="py-2.5 px-4">Họ tên tài xế</th>
                  <th className="py-2.5 px-4">Số điện thoại</th>
                  <th className="py-2.5 px-4">Hạng GPLX · Hạn</th>
                  <th className="py-2.5 px-4">Trạng thái hiện tại</th>
                  <th className="py-2.5 px-4">Chuyến đang phân công</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {drivers.map((d) => {
                  const busyOrder = assignments.find(
                    (a) => a.ma_lai_xe === d.ma_lai_xe && ['CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(a.trang_thai)
                  );
                  return (
                    <tr key={d.ma_lai_xe} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 font-semibold text-[#1B2420]">{d.ho_ten}</td>
                      <td className="py-3 px-4">{d.so_dien_thoai}</td>
                      <td className="py-3 px-4">Hạng {d.hang_gplx} · {d.han_gplx}</td>
                      <td className="py-3 px-4">
                        {busyOrder?.trang_thai === 'DANG_THUC_HIEN' ? (
                          <span className="text-[#1F4E34] font-semibold">Đang chạy công tác</span>
                        ) : busyOrder ? (
                          <span className="text-[#9A6B16] font-medium">Đã có lịch ({busyOrder.so_lenh})</span>
                        ) : (
                          <span className="text-[#2B7A4B] font-medium">Rảnh · Sẵn sàng nhận lệnh</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[12px] text-[#5E6B64]">
                        {busyOrder ? (
                          <div>
                            <strong className="text-[#1F4E34]">{busyOrder.bien_kiem_soat}</strong> ({busyOrder.so_lenh})
                            <div>{busyOrder.khung_gio_bat_dau} → {busyOrder.khung_gio_ket_thuc}</div>
                          </div>
                        ) : (
                          'Chưa có chuyến'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
}
