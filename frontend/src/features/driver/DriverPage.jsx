import React, { useEffect, useState } from 'react';
import { Play, Square, Wrench, Fuel, CheckCircle2, Camera } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { StatusText } from '../../shared/StatusBadge';

const TECH_MODES = [
  { id: 'RUA_XE', label: 'Đi rửa xe' },
  { id: 'DO_XANG', label: 'Đi đổ xăng' },
  { id: 'BAO_DUONG', label: 'Đi bảo dưỡng' },
  { id: 'DANG_KIEM', label: 'Đi đăng kiểm' },
];

export default function DriverPage() {
  const [orders, setOrders] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [msg, setMsg] = useState('');
  const [odoInput, setOdoInput] = useState('');
  const [kmSplit, setKmSplit] = useState({ kmHn: '', kmV1: '', kmV2: '', kmV3: '' });
  const [fuelForm, setFuelForm] = useState({
    maXe: 1,
    ngayDo: '2026-12-26',
    soLit: '',
    thanhTien: '',
    kmDaChay: 400,
    anhHoaDon: '',
  });

  async function load() {
    const [asgns, vehs] = await Promise.all([apiFetch('/assignments'), apiFetch('/vehicles')]);
    setOrders(asgns);
    setVehicles(vehs);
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
  }

  async function toggleTechMode(maXe, mode) {
    setMsg('');
    await apiFetch(`/vehicles/${maXe}/tech-mode`, {
      method: 'POST',
      body: JSON.stringify({ mode }),
    });
    setMsg(
      mode
        ? `Đã bật chế độ ${mode} (tạm dừng tự động kích hoạt Lệnh công tác).`
        : 'Đã tắt chế độ kỹ thuật, xe sẵn sàng chạy Lệnh.'
    );
    await load();
  }

  async function submitFuel(e) {
    e.preventDefault();
    const res = await apiFetch('/fuel', {
      method: 'POST',
      body: JSON.stringify({
        ...fuelForm,
        ghiChu: fuelForm.anhHoaDon ? `Đính kèm ảnh: ${fuelForm.anhHoaDon}` : '',
      }),
    });
    setMsg(`Đã lưu hóa đơn xăng! Định mức dự kiến: ${res.dinh_muc_du_kien}L · Chênh lệch: ${res.chenh_lech_pct}%`);
    setFuelForm({ ...fuelForm, soLit: '', thanhTien: '', anhHoaDon: '' });
  }

  const myVehicle = vehicles[0];

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-6 border-b border-[#E2E7E4] flex items-center justify-between bg-white shrink-0">
        <h2 className="text-[19px] font-semibold text-[#1B2420]">Chuyến đi của tôi</h2>
      </div>

      <div className="p-6 max-w-3xl space-y-5 overflow-y-auto">
        {msg && <div className="bg-[#F4F8F5] border border-[#B7D3C2] text-[#1F4E34] px-4 py-2.5 rounded-lg text-[13px]">{msg}</div>}

        {/* Chế độ tác nghiệp kỹ thuật: Đi rửa xe / Đổ xăng / Bảo dưỡng / Đăng kiểm (UC04) */}
        {myVehicle && (
          <div className="bg-[#FFFDF7] border border-[#E8DFC8] rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[#9A6B16]">
                <Wrench className="w-4 h-4" />
                <span>Chế độ tác nghiệp kỹ thuật ({myVehicle.bien_kiem_soat})</span>
              </div>
              {myVehicle.che_do_ky_thuat && (
                <span className="text-[12px] font-semibold text-[#B84A39]">Đang bật: {myVehicle.che_do_ky_thuat}</span>
              )}
            </div>
            <p className="text-[12.5px] text-[#5E6B64]">
              Bật chế độ này trước khi đánh xe đi rửa, đổ xăng, bảo dưỡng hoặc đăng kiểm để tạm dừng tự động kích hoạt Lệnh công tác và tách riêng km kỹ thuật.
            </p>
            <div className="flex flex-wrap gap-2">
              {TECH_MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => toggleTechMode(myVehicle.ma_xe, m.id)}
                  className={`h-8 px-3 rounded-md border text-[12px] cursor-pointer ${
                    myVehicle.che_do_ky_thuat === m.id
                      ? 'bg-[#275D3E] text-white border-[#275D3E]'
                      : 'bg-white border-[#D5DDD9] text-[#1B2420] hover:bg-[#F7F9F8]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
              {myVehicle.che_do_ky_thuat && (
                <button
                  onClick={() => toggleTechMode(myVehicle.ma_xe, null)}
                  className="h-8 px-3 rounded-md border border-[#B7D3C2] bg-[#E3EDE7] text-[#1F4E34] text-[12px] font-medium cursor-pointer"
                >
                  Hoàn tất (Tắt chế độ)
                </button>
              )}
            </div>
          </div>
        )}

        {/* Assigned orders */}
        <div className="space-y-3">
          <div className="text-[14px] font-semibold text-[#1B2420]">Lệnh điều xe được giao ({orders.length})</div>
          {orders.map((o) => (
            <div key={o.ma_lenh} className="bg-white border border-[#DCE3DF] rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <strong className="text-[14px] text-[#1F4E34]">{o.so_lenh} · {o.bien_kiem_soat}</strong>
                <StatusText status={o.trang_thai} />
              </div>
              <div className="text-[13px] text-[#1B2420]">{o.noi_dung_cong_tac}</div>
              <div className="text-[12px] text-[#5E6B64]">
                Lộ trình: {o.lo_trinh_di} · Giờ khóa: {o.khung_gio_bat_dau} → {o.khung_gio_ket_thuc} · Km GPS: <strong>{o.tong_km_gps} km</strong>
              </div>

              {o.trang_thai === 'HOAN_THANH' && (o.km_hn || o.km_v1 || o.km_v2 || o.km_v3) ? (
                <div className="text-[12px] text-[#1F4E34] bg-[#F4F8F5] border border-[#DCE3DF] rounded px-3 py-1.5">
                  Phân bổ km đã chốt: HN: <strong>{o.km_hn}</strong> · V1: <strong>{o.km_v1}</strong> · V2: <strong>{o.km_v2}</strong> · V3: <strong>{o.km_v3}</strong> km
                </div>
              ) : null}

              {['DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(o.trang_thai) && (
                <div className="space-y-2.5 pt-2 border-t border-[#EDF1EE]">
                  {o.trang_thai === 'DANG_THUC_HIEN' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Km HN"
                        value={kmSplit.kmHn}
                        onChange={(e) => setKmSplit({ ...kmSplit, kmHn: e.target.value })}
                        className="h-8 px-2.5 rounded-md border border-[#D5DDD9] text-[12.5px]"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Km V1"
                        value={kmSplit.kmV1}
                        onChange={(e) => setKmSplit({ ...kmSplit, kmV1: e.target.value })}
                        className="h-8 px-2.5 rounded-md border border-[#D5DDD9] text-[12.5px]"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Km V2"
                        value={kmSplit.kmV2}
                        onChange={(e) => setKmSplit({ ...kmSplit, kmV2: e.target.value })}
                        className="h-8 px-2.5 rounded-md border border-[#D5DDD9] text-[12.5px]"
                      />
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Km V3"
                        value={kmSplit.kmV3}
                        onChange={(e) => setKmSplit({ ...kmSplit, kmV3: e.target.value })}
                        className="h-8 px-2.5 rounded-md border border-[#D5DDD9] text-[12.5px]"
                      />
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      placeholder={o.trang_thai === 'DANG_THUC_HIEN' ? 'Nhập ODO cuối' : 'Nhập ODO đầu (tùy chọn)'}
                      value={odoInput}
                      onChange={(e) => setOdoInput(e.target.value)}
                      className="h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px] w-48"
                    />
                    {!o.da_nhan_thong_bao && (
                      <button
                        onClick={() => doOrderAction(o.ma_lenh, 'ACK')}
                        className="h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px] flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#2B7A4B]" />
                        <span>Xác nhận đã nhận lệnh</span>
                      </button>
                    )}
                    {o.trang_thai === 'DA_BAN_HANH' && (
                      <button
                        onClick={() => doOrderAction(o.ma_lenh, 'START')}
                        className="h-9 px-4 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Bắt đầu chuyến (Mở GPS)</span>
                      </button>
                    )}
                    {o.trang_thai === 'DANG_THUC_HIEN' && (
                      <button
                        onClick={() => doOrderAction(o.ma_lenh, 'FINISH')}
                        className="h-9 px-4 rounded-md bg-[#B84A39] hover:bg-[#993B2C] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Kết thúc chuyến (Khóa GPS)</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick fuel entry + Chụp hóa đơn xăng (F08 / UC8) */}
        <form onSubmit={submitFuel} className="bg-white border border-[#DCE3DF] rounded-lg p-4 space-y-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1F4E34]">
            <Fuel className="w-4 h-4" />
            <span>Ghi nhận & Chụp hóa đơn đổ xăng</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <select
              value={fuelForm.maXe}
              onChange={(e) => setFuelForm({ ...fuelForm, maXe: Number(e.target.value) })}
              className="h-9 px-2.5 rounded-md border border-[#D5DDD9] text-[13px] bg-white"
            >
              {vehicles.map((v) => (
                <option key={v.ma_xe} value={v.ma_xe}>{v.bien_kiem_soat}</option>
              ))}
            </select>
            <input
              type="number"
              step="0.1"
              required
              placeholder="Số lít (vd: 45)"
              value={fuelForm.soLit}
              onChange={(e) => setFuelForm({ ...fuelForm, soLit: e.target.value })}
              className="h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px]"
            />
            <input
              type="number"
              required
              placeholder="Thành tiền (VNĐ)"
              value={fuelForm.thanhTien}
              onChange={(e) => setFuelForm({ ...fuelForm, thanhTien: e.target.value })}
              className="h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px]"
            />
            <label className="h-9 px-3 rounded-md border border-[#D5DDD9] bg-[#F7F9F8] hover:bg-[#ECF2EE] text-[12.5px] text-[#2C3E35] flex items-center justify-center gap-1.5 cursor-pointer truncate">
              <Camera className="w-4 h-4 shrink-0" />
              <span className="truncate">{fuelForm.anhHoaDon || 'Chụp hóa đơn'}</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  setFuelForm({ ...fuelForm, anhHoaDon: f ? f.name : '' });
                }}
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium cursor-pointer"
            >
              Lưu hóa đơn xăng
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
