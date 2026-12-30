import React, { useEffect, useState } from 'react';
import { Play, Square, Wrench, Fuel, CheckCircle2, Camera, ChevronDown, ChevronUp, Phone, Bell, Printer, FileDown } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { StatusText } from '../../shared/StatusBadge';
import { printVehicleOrderForm, downloadVehicleOrderWord } from '../../shared/printOrderForm';

const TECH_MODES = [
  { id: 'RUA_XE', label: 'Rửa xe' },
  { id: 'DO_XANG', label: 'Đổ xăng' },
  { id: 'BAO_DUONG', label: 'Bảo dưỡng' },
  { id: 'DANG_KIEM', label: 'Đăng kiểm' },
];

const TECH_LABELS = Object.fromEntries(TECH_MODES.map((m) => [m.id, m.label]));

function formatVndInput(val) {
  const digits = String(val || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parseVndInput(val) {
  const digits = String(val || '').replace(/\D/g, '');
  return digits ? Number(digits) : 0;
}

export default function DriverPage({ initialTab, onOrdersChanged }) {
  const [activeTab, setActiveTab] = useState(initialTab || 'orders'); // 'orders' | 'fuel'
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [techDrawerOpen, setTechDrawerOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [msg, setMsg] = useState('');
  const [odoInput, setOdoInput] = useState('');
  const [kmSplit, setKmSplit] = useState({ kmHn: '', kmV1: '', kmV2: '', kmV3: '' });
  const [fuelForm, setFuelForm] = useState({
    maXe: 1,
    ngayDo: '2026-12-26',
    soLit: '',
    thanhTien: '',
    anhHoaDon: '',
    previewUrl: '',
  });

  async function load() {
    const [asgns, vehs, notifs] = await Promise.all([
      apiFetch('/assignments'),
      apiFetch('/vehicles'),
      apiFetch('/driver-notifications').catch(() => []),
    ]);
    setOrders(asgns);
    setVehicles(vehs);
    setNotifications(notifs || []);
    if (vehs.length > 0) {
      setFuelForm((prev) => ({
        ...prev,
        maXe: vehs.some((v) => v.ma_xe === prev.maXe) ? prev.maXe : vehs[0].ma_xe,
      }));
    }
  }

  async function markNotificationRead(id) {
    await apiFetch(`/driver-notifications/${id}/read`, { method: 'POST' });
    await load();
  }

  useEffect(() => {
    load();
  }, []);

  async function doOrderAction(id, action) {
    setMsg('');
    await apiFetch(`/assignments/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({
        action,
        odoDau: odoInput || undefined,
        odoCuoi: odoInput || undefined,
        ...(action === 'FINISH'
          ? {
              kmHn: Number(kmSplit.kmHn || 0),
              kmV1: Number(kmSplit.kmV1 || 0),
              kmV2: Number(kmSplit.kmV2 || 0),
              kmV3: Number(kmSplit.kmV3 || 0),
            }
          : {}),
      }),
    });
    setMsg(
      action === 'START'
        ? 'Đã bắt đầu chuyến và mở bản đồ GPS.'
        : action === 'FINISH'
        ? 'Đã chốt kết thúc chuyến, lưu phân bổ km (HN/V1/V2/V3) và khóa bản đồ GPS.'
        : 'Đã xác nhận nhận lệnh.'
    );
    setOdoInput('');
    setKmSplit({ kmHn: '', kmV1: '', kmV2: '', kmV3: '' });
    await load();
    if (onOrdersChanged) onOrdersChanged();
  }

  async function toggleTechMode(maXe, mode) {
    setMsg('');
    await apiFetch(`/vehicles/${maXe}/tech-mode`, {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
    setTechDrawerOpen(false);
    setMsg(
      mode
        ? `Đã bật chế độ "${TECH_LABELS[mode] || mode}" (tạm dừng tự động mở Lệnh công tác).`
        : 'Đã hoàn tất việc kỹ thuật — xe sẵn sàng chạy Lệnh.'
    );
    await load();
  }

  async function submitFuel(e) {
    e.preventDefault();
    const soLitNum = Number(fuelForm.soLit || 0);
    const thanhTienNum = parseVndInput(fuelForm.thanhTien);
    if (soLitNum <= 0 || thanhTienNum <= 0) {
      setMsg('Vui lòng nhập đầy đủ số lít và thành tiền hợp lệ.');
      return;
    }
    const res = await apiFetch('/fuel', {
      method: 'POST',
      body: JSON.stringify({
        maXe: fuelForm.maXe,
        ngayDo: fuelForm.ngayDo,
        soLit: soLitNum,
        thanhTien: thanhTienNum,
        kmDaChay: 400,
        anhHoaDonTen: fuelForm.anhHoaDon || '',
        anhHoaDonData: fuelForm.previewUrl || '',
        ghiChu: fuelForm.anhHoaDon ? `Ảnh hóa đơn: ${fuelForm.anhHoaDon}` : '',
      }),
    });
    setMsg(
      `Đã lưu hóa đơn xăng (${soLitNum}L · ${thanhTienNum.toLocaleString('vi-VN')} đ) và gửi về Kế toán! Chênh lệch định mức: ${res.chenh_lech_pct}%`
    );
    setFuelForm((prev) => ({ ...prev, soLit: '', thanhTien: '', anhHoaDon: '', previewUrl: '' }));
  }

  const myVehicle = vehicles[0];
  const unackCount = orders.filter(
    (o) => !o.da_nhan_thong_bao && ['DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(o.trang_thai)
  ).length;

  return (
    <div className="flex flex-col h-full bg-transparent">
      {/* Header gọn gàng, nền trắng */}
      <div className="h-14 px-4 sm:px-6 border-b border-[#DCE6F2] flex items-center justify-between gap-2 bg-white/95 backdrop-blur-xs shrink-0">
        <h2 className="text-[17px] sm:text-[18px] font-bold text-[#1B2420] truncate">Chuyến đi của tôi</h2>
        {vehicles.length > 0 && (
          <span className="text-[12.5px] font-semibold text-[#164B82] bg-[#EAF2FB] border border-[#C2D8EE] px-3 py-1 rounded-full shrink-0">
            {vehicles.map((v) => v.bien_kiem_soat).join(', ')}
          </span>
        )}
      </div>

      {/* Thanh 2 Tab sạch sẽ */}
      <div className="px-4 sm:px-6 bg-white border-b border-[#DCE6F2] flex items-center gap-6 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`py-3 text-[14px] border-b-2 transition-colors cursor-pointer ${
            activeTab === 'orders'
              ? 'border-[#1D5B9B] text-[#164B82] font-semibold'
              : 'border-transparent text-[#5E6B64] hover:text-[#1B2420]'
          }`}
        >
          Lệnh điều xe ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('fuel')}
          className={`py-3 text-[14px] border-b-2 transition-colors cursor-pointer ${
            activeTab === 'fuel'
              ? 'border-[#1D5B9B] text-[#164B82] font-semibold'
              : 'border-transparent text-[#5E6B64] hover:text-[#1B2420]'
          }`}
        >
          Hóa đơn đổ xăng
        </button>
      </div>

      <div className="p-4 sm:p-6 max-w-3xl w-full space-y-4 overflow-y-auto">
        {msg && (
          <div className="bg-[#EAF2FB] border border-[#B8D2EC] text-[#1D5B9B] px-4 py-2.5 rounded-lg text-[13px]">
            {msg}
          </div>
        )}

        {unackCount > 0 && activeTab === 'orders' && (
          <div className="bg-[#FFFDF5] border border-[#E5D3A8] text-[#8A5A12] px-4 py-2.5 rounded-lg text-[13px] flex items-center gap-2">
            <Bell className="w-4 h-4 shrink-0" />
            <span>
              Bạn có <strong>{unackCount} lệnh điều xe mới</strong> từ Phòng 7 — vui lòng bấm{' '}
              <strong>Xác nhận nhận lệnh</strong> bên dưới để báo đã nắm lịch trình.
            </span>
          </div>
        )}

        {notifications.filter((n) => !n.da_doc).length > 0 && (
          <div className="space-y-2">
            {notifications
              .filter((n) => !n.da_doc)
              .map((n) => (
                <div
                  key={n.id}
                  className="bg-[#FDF5F4] border border-[#E5B8B1] text-[#7F2418] px-4 py-2.5 rounded-lg text-[13px] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-[12.5px]">
                      Lệnh thông báo từ {n.nguoi_gui} ({n.bien_kiem_soat}) · {String(n.thoi_gian).slice(11, 16)}
                    </div>
                    <div className="text-[#1B2420] mt-0.5">{n.noi_dung}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => markNotificationRead(n.id)}
                    className="h-8 px-3 rounded-lg bg-white border border-[#DCA79E] hover:bg-[#F9E6E3] text-[#8F2E22] text-[12px] font-medium shrink-0 cursor-pointer"
                  >
                    Đã nắm
                  </button>
                </div>
              ))}
          </div>
        )}

        {/* TAB 1: LỆNH ĐIỀU XE (ưu tiên lên đầu) + Thanh 1 dòng Việc kỹ thuật */}
        {activeTab === 'orders' && (
          <>
            <div className="space-y-3">
              {orders.length === 0 ? (
                <div className="bg-white border border-[#DCE6F2] rounded-xl p-6 text-center text-[13px] text-[#5E6B64]">
                  Hiện chưa có Lệnh điều xe nào được phân công cho bạn.
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.ma_lenh} className="bg-white border border-[#D8E2DC] rounded-2xl overflow-hidden shadow-xs">
                    <div className="px-4 sm:px-5 py-3 bg-[#F4F8FC] border-b border-[#E3ECE7] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <strong className="text-[15px] font-bold text-[#164B82] truncate">{o.so_lenh}</strong>
                        <span className="text-[12.5px] font-semibold text-[#1D5B9B] bg-white border border-[#C2D8EE] px-2.5 py-0.5 rounded-full shrink-0">
                          {o.bien_kiem_soat}
                        </span>
                      </div>
                      <StatusText status={o.trang_thai} />
                    </div>

                    <div className="p-4 sm:p-5 space-y-3.5">
                      <div className="text-[16px] font-semibold text-[#1B2420] leading-snug">
                        {o.noi_dung_cong_tac}
                      </div>

                      {/* Khối thông số khoa học, chia ô rõ ràng dễ đọc trên điện thoại */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="bg-[#F7FAFD] border border-[#E2EBF4] rounded-xl px-3.5 py-2.5">
                          <div className="text-[11px] font-medium text-[#5E6B64]">Khung giờ thực hiện</div>
                          <div className="text-[14px] font-semibold text-[#1B2420] mt-0.5">
                            {o.khung_gio_bat_dau} → {o.khung_gio_ket_thuc}
                          </div>
                        </div>
                        <div className="bg-[#F7FAFD] border border-[#E2EBF4] rounded-xl px-3.5 py-2.5">
                          <div className="text-[11px] font-medium text-[#5E6B64]">Quãng đường GPS ghi nhận</div>
                          <div className="text-[14px] font-bold text-[#164B82] mt-0.5">
                            {o.tong_km_gps} km
                          </div>
                        </div>
                        <div className="sm:col-span-2 bg-[#F7FAFD] border border-[#E2EBF4] rounded-xl px-3.5 py-2.5">
                          <div className="text-[11px] font-medium text-[#5E6B64]">Lộ trình công tác</div>
                          <div className="text-[14px] font-medium text-[#1B2420] mt-0.5 leading-snug">
                            {o.lo_trinh_di}
                          </div>
                        </div>
                      </div>

                      {(o.nguoi_de_nghi || o.so_dien_thoai_lien_he) && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[13px] text-[#5E6B64]">
                          <span>
                            Đầu mối: <strong className="text-[#1B2420]">{o.nguoi_de_nghi || o.ten_don_vi}</strong>
                          </span>
                          {o.so_dien_thoai_lien_he && (
                            <a
                              href={`tel:${String(o.so_dien_thoai_lien_he).replace(/[^0-9+]/g, '')}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAF2FB] border border-[#C2D8EE] text-[#164B82] text-[13px] font-semibold hover:bg-[#E0EFE6]"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              <span>{o.so_dien_thoai_lien_he}</span>
                            </a>
                          )}
                        </div>
                      )}

                      {/* Nút xem/tải nhanh Biểu mẫu Lệnh điều xe để kiểm soát giấy tờ trực tiếp trên điện thoại */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => printVehicleOrderForm(o, o)}
                          className="h-9 px-3 rounded-xl border border-[#C2D8EE] bg-[#F4F8FC] hover:bg-[#E3EFFB] text-[#164B82] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Biểu mẫu Lệnh</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadVehicleOrderWord(o, o)}
                          className="h-9 px-3 rounded-xl border border-[#D4DCD7] bg-white hover:bg-[#F4F8FC] text-[#1B2420] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5" />
                          <span>Tải Word</span>
                        </button>
                      </div>

                      {o.trang_thai === 'HOAN_THANH' && (o.km_hn || o.km_v1 || o.km_v2 || o.km_v3) ? (
                        <div className="text-[12px] text-[#1D5B9B] bg-[#F4F8FC] border border-[#DCE6E0] rounded-lg px-3 py-1.5">
                          Phân bổ km đã chốt: HN: <strong>{o.km_hn}</strong> · V1: <strong>{o.km_v1}</strong> · V2:{' '}
                          <strong>{o.km_v2}</strong> · V3: <strong>{o.km_v3}</strong> km
                        </div>
                      ) : null}

                      {['DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(o.trang_thai) && (
                        <div className="space-y-2.5 pt-2.5 border-t border-[#EEF2EF]">
                          {o.trang_thai === 'DANG_THUC_HIEN' && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <input
                                type="number"
                                step="0.1"
                                placeholder="Km HN"
                                value={kmSplit.kmHn}
                                onChange={(e) => setKmSplit({ ...kmSplit, kmHn: e.target.value })}
                                className="h-9 px-2.5 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420] text-[12.5px] focus:outline-none focus:border-[#1D5B9B]"
                              />
                              <input
                                type="number"
                                step="0.1"
                                placeholder="Km V1"
                                value={kmSplit.kmV1}
                                onChange={(e) => setKmSplit({ ...kmSplit, kmV1: e.target.value })}
                                className="h-9 px-2.5 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420] text-[12.5px] focus:outline-none focus:border-[#1D5B9B]"
                              />
                              <input
                                type="number"
                                step="0.1"
                                placeholder="Km V2"
                                value={kmSplit.kmV2}
                                onChange={(e) => setKmSplit({ ...kmSplit, kmV2: e.target.value })}
                                className="h-9 px-2.5 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420] text-[12.5px] focus:outline-none focus:border-[#1D5B9B]"
                              />
                              <input
                                type="number"
                                step="0.1"
                                placeholder="Km V3"
                                value={kmSplit.kmV3}
                                onChange={(e) => setKmSplit({ ...kmSplit, kmV3: e.target.value })}
                                className="h-9 px-2.5 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420] text-[12.5px] focus:outline-none focus:border-[#1D5B9B]"
                              />
                            </div>
                          )}

                          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                            <input
                              type="number"
                              placeholder={o.trang_thai === 'DANG_THUC_HIEN' ? 'Nhập ODO cuối' : 'Nhập ODO đầu (tùy chọn)'}
                              value={odoInput}
                              onChange={(e) => setOdoInput(e.target.value)}
                              className="h-10 px-3.5 rounded-xl border border-[#D4DCD7] bg-white text-[#1B2420] text-[13.5px] w-full sm:w-52 focus:outline-none focus:border-[#1D5B9B]"
                            />
                            {!o.da_nhan_thong_bao && (
                              <button
                                onClick={() => doOrderAction(o.ma_lenh, 'ACK')}
                                className="h-10 px-4 rounded-xl border border-[#C2D8EE] bg-white hover:bg-[#F4F8FC] text-[#164B82] text-[13.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4 text-[#1D5B9B]" />
                                <span>Xác nhận nhận lệnh</span>
                              </button>
                            )}
                            {o.trang_thai === 'DA_BAN_HANH' && (
                              <button
                                onClick={() => doOrderAction(o.ma_lenh, 'START')}
                                className="h-10 px-5 rounded-xl bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Play className="w-4 h-4" />
                                <span>Bắt đầu chuyến</span>
                              </button>
                            )}
                            {o.trang_thai === 'DANG_THUC_HIEN' && (
                              <button
                                onClick={() => doOrderAction(o.ma_lenh, 'FINISH')}
                                className="h-10 px-5 rounded-xl bg-[#B84A39] hover:bg-[#9C3B2C] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Square className="w-4 h-4" />
                                <span>Kết thúc chuyến</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Thanh 1 dòng siêu gọn: Việc kỹ thuật (Rửa xe / Đổ xăng / Bảo dưỡng / Đăng kiểm) */}
            {myVehicle && (
              <div
                className={`rounded-xl border p-3.5 transition-colors ${
                  myVehicle.che_do_ky_thuat
                    ? 'bg-[#FFFDF7] border-[#E5D3A8]'
                    : 'bg-white border-[#D4E3F3]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[13px] min-w-0">
                    <Wrench
                      className={`w-4 h-4 shrink-0 ${
                        myVehicle.che_do_ky_thuat ? 'text-[#9A6B16]' : 'text-[#5E6B64]'
                      }`}
                    />
                    <span className="font-medium text-[#1B2420] truncate">
                      {myVehicle.che_do_ky_thuat
                        ? `Xe ${myVehicle.bien_kiem_soat} · Đang bật: ${TECH_LABELS[myVehicle.che_do_ky_thuat] || myVehicle.che_do_ky_thuat}`
                        : `Xe ${myVehicle.bien_kiem_soat} · Sẵn sàng chạy lệnh`}
                    </span>
                  </div>
                  {myVehicle.che_do_ky_thuat ? (
                    <button
                      type="button"
                      onClick={() => toggleTechMode(myVehicle.ma_xe, null)}
                      className="h-8 px-3 rounded-lg bg-[#9A6B16] hover:bg-[#7F5711] text-white text-[12px] font-medium shrink-0 cursor-pointer"
                    >
                      Hoàn tất
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setTechDrawerOpen((v) => !v)}
                      className="h-8 px-3 rounded-lg border border-[#D4DCD7] bg-white hover:bg-[#F4F8FC] text-[#2C3E35] text-[12px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>Việc kỹ thuật</span>
                      {techDrawerOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                {techDrawerOpen && !myVehicle.che_do_ky_thuat && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 mt-3 border-t border-[#EEF2EF]">
                    {TECH_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleTechMode(myVehicle.ma_xe, m.id)}
                        className="h-9 px-3 rounded-lg border border-[#D4DCD7] bg-white hover:bg-[#EAF2FB] hover:border-[#1D5B9B] text-[#1B2420] text-[12.5px] font-medium cursor-pointer"
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* TAB 2: HÓA ĐƠN ĐỔ XĂNG (nền trắng sạch, tự chấm tiền, ảnh đính kèm) */}
        {activeTab === 'fuel' && (
          <form onSubmit={submitFuel} className="bg-white border border-[#D4E3F3] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[14.5px] font-semibold text-[#1B2420]">
                <Fuel className="w-4 h-4 text-[#1D5B9B]" />
                <span>Hóa đơn đổ xăng</span>
              </div>
              {vehicles.length > 1 ? (
                <select
                  value={fuelForm.maXe}
                  onChange={(e) => setFuelForm({ ...fuelForm, maXe: Number(e.target.value) })}
                  className="h-8 px-2.5 rounded-lg border border-[#D4DCD7] text-[12.5px] bg-white text-[#1B2420]"
                >
                  {vehicles.map((v) => (
                    <option key={v.ma_xe} value={v.ma_xe}>
                      {v.bien_kiem_soat}
                    </option>
                  ))}
                </select>
              ) : (
                myVehicle && (
                  <span className="text-[12px] font-mono font-semibold text-[#1D5B9B] bg-[#EAF2FB] px-2.5 py-0.5 rounded">
                    {myVehicle.bien_kiem_soat}
                  </span>
                )
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12.5px] text-[#5E6B64] mb-1">Số lít đổ</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  required
                  placeholder="VD: 35"
                  value={fuelForm.soLit}
                  onChange={(e) => setFuelForm({ ...fuelForm, soLit: e.target.value })}
                  className="w-full h-10 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420] text-[13.5px] focus:outline-none focus:border-[#1D5B9B]"
                />
              </div>
              <div>
                <label className="block text-[12.5px] text-[#5E6B64] mb-1">Thành tiền (tự thêm dấu chấm)</label>
                <div className="relative">
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="VD: 782.250"
                    value={fuelForm.thanhTien}
                    onChange={(e) => setFuelForm({ ...fuelForm, thanhTien: formatVndInput(e.target.value) })}
                    className="w-full h-10 pl-3 pr-12 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420] text-[13.5px] font-medium tabular-nums focus:outline-none focus:border-[#1D5B9B]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#76827B] pointer-events-none">
                    VNĐ
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] text-[#5E6B64] mb-1">Ảnh hóa đơn xăng dầu</label>
              <label className="w-full h-10 px-3.5 rounded-lg border border-dashed border-[#B7CEC1] bg-white hover:bg-[#F4F8FC] text-[13px] text-[#1D5B9B] font-medium flex items-center justify-center gap-2 cursor-pointer truncate">
                <Camera className="w-4 h-4 shrink-0" />
                <span className="truncate">{fuelForm.anhHoaDon || 'Chụp hoặc chọn ảnh hóa đơn'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setFuelForm((prev) => ({ ...prev, anhHoaDon: f.name, previewUrl: String(reader.result || '') }));
                    };
                    reader.readAsDataURL(f);
                  }}
                />
              </label>
            </div>

            {fuelForm.previewUrl && (
              <div className="flex items-center gap-3 pt-1">
                <img
                  src={fuelForm.previewUrl}
                  alt="Xem trước hóa đơn"
                  className="h-24 w-auto rounded-lg border border-[#D4E3F3] object-contain bg-white"
                />
                <div className="text-[12px] text-[#5E6B64] truncate">{fuelForm.anhHoaDon}</div>
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="h-10 px-5 rounded-lg bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[13.5px] font-medium cursor-pointer"
              >
                Lưu &amp; Gửi về Kế toán
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
