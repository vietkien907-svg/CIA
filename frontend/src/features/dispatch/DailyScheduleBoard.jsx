import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Send, X } from 'lucide-react';
import { apiFetch } from '../../shared/api';

const START_MIN = 360; // 06:00
const END_MIN = 1200;  // 20:00
const SPAN = END_MIN - START_MIN;

function toDateStr(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseHHMM(dtStr) {
  const m = String(dtStr || '').match(/(\d{2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function fmtMin(m) {
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function daysUntil(dateStr) {
  if (!dateStr) return 999;
  const target = new Date(`${String(dateStr).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(target.getTime())) return 999;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function evaluateTripAlert(trip, nowMin, isSameDay) {
  if (!isSameDay) return null;
  const s = parseHHMM(trip.khung_gio_bat_dau);
  const e = parseHHMM(trip.tg_ve_du_kien || trip.khung_gio_ket_thuc);
  if (s === null || e === null) return null;
  if (trip.trang_thai === 'DA_BAN_HANH' && nowMin > s + 15) {
    return `Trễ xuất +${nowMin - s}p`;
  }
  if (trip.trang_thai === 'DANG_THUC_HIEN' && nowMin > e) {
    return `Quá giờ về +${nowMin - e}p`;
  }
  return null;
}

export default function DailyScheduleBoard({ vehicles = [], assignments = [], drivers = [] }) {
  const [selectedDate, setSelectedDate] = useState('2026-12-26');
  const [filter, setFilter] = useState('ALL');
  const [nowMin, setNowMin] = useState(() => {
    const d = new Date();
    const cur = d.getHours() * 60 + d.getMinutes();
    return cur >= START_MIN && cur <= END_MIN ? cur : 690;
  });
  const [selectedTripId, setSelectedTripId] = useState(null);
  const [notifyTarget, setNotifyTarget] = useState(null);
  const [notifyText, setNotifyText] = useState('');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState('');

  // Tự động cập nhật đồng hồ mỗi 30 giây
  useEffect(() => {
    const timer = setInterval(() => {
      const d = new Date();
      const cur = d.getHours() * 60 + d.getMinutes();
      if (cur >= START_MIN && cur <= END_MIN) setNowMin(cur);
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const dayTrips = useMemo(() => {
    return assignments.filter((a) => {
      const d = String(a.khung_gio_bat_dau || '').slice(0, 10);
      return d === selectedDate && a.trang_thai !== 'DA_HUY';
    });
  }, [assignments, selectedDate]);

  const driverByVehicle = useMemo(() => {
    const map = {};
    drivers.forEach((d) => {
      if (d.ma_xe_phu_trach) map[d.ma_xe_phu_trach] = d;
    });
    return map;
  }, [drivers]);

  const isTodayOrDemoDay = selectedDate === '2026-12-26' || selectedDate === toDateStr(new Date());

  const rowsData = useMemo(() => {
    return vehicles.map((v) => {
      const vt = dayTrips.filter((t) => t.ma_xe === v.ma_xe);
      const inspDays = daysUntil(v.han_dang_kiem);
      const odoRem = 5000 - (Number(v.so_km_hien_tai || 0) % 5000);
      const nearMaint = odoRem <= 500;
      const urgentInsp = inspDays <= 30;
      const needTech = v.trang_thai === 'BAO_DUONG' || urgentInsp || nearMaint;

      let bucket = 'FREE';
      let label = 'Sẵn sàng';
      let cls = 'bg-[#F4F6F5] text-[#4B5751] border border-[#D4E3F3]';
      let alertTrip = null;

      for (const t of vt) {
        const al = evaluateTripAlert(t, nowMin, isTodayOrDemoDay);
        if (al) {
          bucket = 'ALERT';
          label = al;
          cls = 'bg-[#FDF2F0] text-[#8F2E22] border border-[#E5B8B1] font-medium';
          alertTrip = t;
          break;
        }
      }
      if (bucket === 'FREE') {
        if (v.trang_thai === 'BAO_DUONG') {
          bucket = 'TECH';
          label = 'Bảo dưỡng';
          cls = 'bg-[#FEF9EC] text-[#855B14] border border-[#E6D19E]';
        } else {
          const running = vt.find((t) => t.trang_thai === 'DANG_THUC_HIEN');
          if (running) {
            bucket = 'RUNNING';
            label = 'Đang chạy';
            cls = 'bg-[#E3EFFB] text-[#164B82] border border-[#B5D2C1] font-medium';
          }
        }
      }

      const techShort = urgentInsp
        ? `ĐK ${inspDays}d`
        : v.trang_thai === 'BAO_DUONG'
        ? 'Đang BD'
        : nearMaint
        ? 'Sắp BD'
        : `ĐK ${String(v.han_dang_kiem || '').slice(5, 10).split('-').reverse().join('/')}`;

      const assignedDrv =
        (alertTrip && drivers.find((d) => d.ma_lai_xe === alertTrip.ma_lai_xe)) ||
        (vt[0] && drivers.find((d) => d.ma_lai_xe === vt[0].ma_lai_xe)) ||
        driverByVehicle[v.ma_xe] ||
        drivers[0] ||
        null;

      return { v, vt, bucket, label, cls, alertTrip, inspDays, urgentInsp, nearMaint, needTech, techShort, assignedDrv };
    });
  }, [vehicles, dayTrips, drivers, driverByVehicle, nowMin, isTodayOrDemoDay]);

  const counts = useMemo(
    () => ({
      ALL: rowsData.length,
      ALERT: rowsData.filter((r) => r.bucket === 'ALERT').length,
      RUNNING: rowsData.filter((r) => r.bucket === 'RUNNING').length,
      FREE: rowsData.filter((r) => r.bucket === 'FREE').length,
      TECH: rowsData.filter((r) => r.needTech).length,
    }),
    [rowsData]
  );

  const visibleRows = useMemo(() => {
    return rowsData.filter((r) => {
      if (filter === 'ALL') return true;
      if (filter === 'TECH') return r.needTech;
      return r.bucket === filter;
    });
  }, [rowsData, filter]);

  const alertsList = rowsData.filter((r) => r.bucket === 'ALERT');
  const urgentInspList = rowsData.filter((r) => r.urgentInsp);
  const selectedTrip = dayTrips.find((t) => t.ma_lenh === selectedTripId) || dayTrips[0] || null;
  const nowPct = Math.max(0, Math.min(100, ((nowMin - START_MIN) / SPAN) * 100));

  function openNotify(row) {
    const defaultMsg =
      row.bucket === 'ALERT'
        ? `Đề nghị báo cáo ngay tình trạng ${row.alertTrip?.so_lenh || row.v.bien_kiem_soat} (${row.label}) về Phòng 7.`
        : row.urgentInsp
        ? `Bố trí đưa xe ${row.v.bien_kiem_soat} đi đăng kiểm trước ngày ${row.v.han_dang_kiem}.`
        : `Nhắc chuẩn bị xe ${row.v.bien_kiem_soat} sẵn sàng theo lịch điều phối ngày ${selectedDate}.`;
    setNotifyTarget(row);
    setNotifyText(defaultMsg);
  }

  async function handleSendNotify(e) {
    e.preventDefault();
    if (!notifyTarget || !notifyText.trim()) return;
    setSending(true);
    try {
      await apiFetch('/driver-notifications', {
        method: 'POST',
        body: JSON.stringify({
          maXe: notifyTarget.v.ma_xe,
          bienKiemSoat: notifyTarget.v.bien_kiem_soat,
          maLaiXe: notifyTarget.assignedDrv?.ma_lai_xe || null,
          tenLaiXe: notifyTarget.assignedDrv?.ho_ten || 'Tài xế phụ trách',
          noiDung: notifyText.trim(),
        }),
      });
      setToast(
        `Đã gửi lệnh thông báo tới ${notifyTarget.assignedDrv?.ho_ten || 'tài xế'} (${notifyTarget.v.bien_kiem_soat}).`
      );
      setNotifyTarget(null);
      setNotifyText('');
    } finally {
      setSending(false);
    }
  }

  const chips = [
    { id: 'ALL', label: `Tất cả (${counts.ALL})` },
    { id: 'ALERT', label: `Trễ giờ (${counts.ALERT})` },
    { id: 'RUNNING', label: `Đang chạy (${counts.RUNNING})` },
    { id: 'FREE', label: `Xe trống (${counts.FREE})` },
    { id: 'TECH', label: `BD/ĐK (${counts.TECH})` },
  ];

  return (
    <div className="space-y-3">
      {/* Thanh điều khiển gọn 1 dòng */}
      <div className="bg-white border border-[#D4E3F3] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setFilter(c.id)}
              className={`h-7 px-2.5 rounded-lg border text-[12px] cursor-pointer transition-colors ${
                filter === c.id
                  ? 'bg-[#E3EFFB] border-[#1D5B9B] text-[#164B82] font-semibold'
                  : 'bg-white border-[#D4DCD7] text-[#3B4B43] hover:bg-[#F4F8FC]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-7 px-2 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420]"
          />
          <div className="flex items-center gap-1.5 px-2 h-7 rounded-lg border border-[#D4DCD7] bg-[#F7FAFD]">
            <span className="text-[#5E6B64]">Giờ:</span>
            <input
              type="range"
              min={START_MIN}
              max={1080}
              step={15}
              value={nowMin}
              onChange={(e) => setNowMin(Number(e.target.value))}
              className="w-20 accent-[#1D5B9B] cursor-pointer"
            />
            <span className="font-mono font-semibold text-[#164B82]">{fmtMin(nowMin)}</span>
          </div>
        </div>
      </div>

      {/* Dòng cảnh báo gọn nếu có trễ giờ hoặc ĐK <= 30 ngày */}
      {(alertsList.length > 0 || urgentInspList.length > 0) && (
        <div className="px-4 py-2 rounded-xl bg-[#FDF5F4] border border-[#EAD0CC] text-[12px] text-[#8F2E22] flex flex-wrap items-center gap-2">
          <Bell className="w-3.5 h-3.5 shrink-0" />
          <span>
            <strong>Cảnh báo ({fmtMin(nowMin)}):</strong>{' '}
            {alertsList.map((a) => `${a.v.bien_kiem_soat} (${a.label})`).join(' · ')}
            {alertsList.length > 0 && urgentInspList.length > 0 ? ' | ' : ''}
            {urgentInspList.map((u) => `${u.v.bien_kiem_soat} (ĐK còn ${u.inspDays} ngày)`).join(' · ')}
          </span>
        </div>
      )}

      {toast && (
        <div className="px-4 py-2 rounded-xl bg-[#EAF2FB] border border-[#B8D2EC] text-[12.5px] text-[#1D5B9B] font-medium">
          {toast}
        </div>
      )}

      {/* Lưới lịch ngang 06:00 -> 20:00 (Không thanh cuộn ngang, tự co giãn theo khung) */}
      <div className="bg-white border border-[#D4E3F3] rounded-xl overflow-hidden">
        <div className="grid grid-cols-[205px_1fr_76px] border-b border-[#D4E3F3] bg-[#F2F6F4] text-[11.5px] font-semibold text-[#3B4B43]">
          <div className="px-3 py-2 border-r border-[#D4E3F3]">Xe · Trạng thái · BD/ĐK</div>
          <div className="grid grid-cols-7 border-r border-[#D4E3F3]">
            {['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18–20h'].map((h) => (
              <div key={h} className="py-2 px-1.5 border-r border-[#DCE6F2] last:border-r-0 truncate">
                {h}
              </div>
            ))}
          </div>
          <div className="py-2 text-center">Nhắc TX</div>
        </div>

        <div className="divide-y divide-[#EEF2EF]">
          {visibleRows.map((row) => {
            const { v, vt, label, cls, urgentInsp, nearMaint, techShort } = row;
            const techCls = urgentInsp
              ? 'text-[#9E3A2B] font-semibold'
              : nearMaint || v.trang_thai === 'BAO_DUONG'
              ? 'text-[#855B14] font-medium'
              : 'text-[#6B7770]';

            return (
              <div
                key={v.ma_xe}
                className="grid grid-cols-[205px_1fr_76px] min-h-[50px] items-stretch bg-white hover:bg-[#FAFDFB]"
              >
                <div className="px-3 py-1.5 border-r border-[#D4E3F3] flex flex-col justify-center gap-0.5 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[12px] text-[#1B2420] truncate">{v.bien_kiem_soat}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded whitespace-nowrap ${cls}`}>{label}</span>
                  </div>
                  <div className="flex items-center justify-between gap-1 text-[10.5px]">
                    <span className="text-[#5E6B64] truncate">{v.so_cho} chỗ</span>
                    <span className={`${techCls} shrink-0`}>{techShort}</span>
                  </div>
                </div>

                <div className="relative grid grid-cols-7 border-r border-[#D4E3F3]">
                  {Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="border-r border-[#F2F5F3] last:border-r-0" />
                  ))}
                  {isTodayOrDemoDay && (
                    <div
                      style={{ left: `${nowPct}%` }}
                      className="absolute top-0 bottom-0 w-[1.5px] bg-[#C96B5E] z-10 pointer-events-none"
                    />
                  )}

                  {v.trang_thai === 'BAO_DUONG' ? (
                    <div className="absolute inset-y-1.5 left-1.5 right-1.5 rounded border border-dashed border-[#E5D3A8] bg-[#FFFDF7] flex items-center justify-center text-[11px] text-[#855B14]">
                      Khóa lịch · Đang bảo dưỡng ({techShort})
                    </div>
                  ) : (
                    vt.map((t) => {
                      const s = Math.max(START_MIN, parseHHMM(t.khung_gio_bat_dau) ?? START_MIN);
                      const rawE = parseHHMM(t.tg_ve_du_kien || t.khung_gio_ket_thuc) ?? s + 120;
                      const e = Math.min(END_MIN, Math.max(s + 30, rawE));
                      const lPct = ((s - START_MIN) / SPAN) * 100;
                      const wPct = ((e - s) / SPAN) * 100;
                      const bufPct = Math.min(100 - (lPct + wPct), (30 / SPAN) * 100);
                      const al = evaluateTripAlert(t, nowMin, isTodayOrDemoDay);

                      const sty = al
                        ? { background: '#FDF2F0', border: '1px solid #DFABA2', color: '#8F2E22' }
                        : t.trang_thai === 'DANG_THUC_HIEN'
                        ? { background: '#E3EFFB', border: '1px solid #B5D2C1', color: '#164B82' }
                        : t.trang_thai === 'DA_BAN_HANH'
                        ? { background: '#EDF3FA', border: '1px solid #BDD0E6', color: '#234970' }
                        : { background: '#FEF9EC', border: '1px solid #E6D19E', color: '#855B14' };

                      return (
                        <React.Fragment key={t.ma_lenh}>
                          <button
                            type="button"
                            onClick={() => setSelectedTripId(t.ma_lenh)}
                            style={{ left: `${lPct}%`, width: `${wPct}%`, ...sty }}
                            className={`absolute top-1.5 bottom-1.5 rounded-l px-1.5 text-left flex flex-col justify-center cursor-pointer z-20 overflow-hidden ${
                              selectedTrip?.ma_lenh === t.ma_lenh ? 'ring-1 ring-[#1D5B9B]' : ''
                            }`}
                          >
                            <div className="text-[10.5px] font-semibold truncate">
                              {t.so_lenh} · {t.ten_don_vi || ''}
                            </div>
                            <div className="text-[9.5px] opacity-85 truncate">
                              {String(t.khung_gio_bat_dau).slice(11, 16)}–{String(t.tg_ve_du_kien || t.khung_gio_ket_thuc).slice(11, 16)}
                              {al ? ` · ${al}` : ''}
                            </div>
                          </button>
                          {bufPct > 0 && (
                            <div
                              title="Khung đệm 30 phút chống trùng lịch"
                              style={{
                                left: `${lPct + wPct}%`,
                                width: `${bufPct}%`,
                                backgroundImage:
                                  'repeating-linear-gradient(-45deg, rgba(46,107,78,0.12), rgba(46,107,78,0.12) 4px, rgba(46,107,78,0.03) 4px, rgba(46,107,78,0.03) 8px)',
                              }}
                              className="absolute top-1.5 bottom-1.5 rounded-r border border-l-0 border-[#C2D8EE] z-10"
                            />
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-center px-1.5">
                  <button
                    type="button"
                    onClick={() => openNotify(row)}
                    className="h-7 px-2 rounded-md border border-[#D4DCD7] bg-white hover:bg-[#EAF2FB] text-[11px] text-[#1D5B9B] font-medium cursor-pointer"
                  >
                    Nhắc TX
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer tóm tắt chuyến đang chọn */}
        <div className="px-4 py-2 bg-[#F7FAFD] border-t border-[#DCE6F2] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4B5751]">
          {selectedTrip ? (
            <span>
              Đang chọn: <strong className="text-[#1B2420]">{selectedTrip.so_lenh}</strong> ·{' '}
              {selectedTrip.bien_kiem_soat} · Tài xế <strong>{selectedTrip.ten_lai_xe}</strong> ·{' '}
              {selectedTrip.lo_trinh_di}
            </span>
          ) : (
            <span>Chưa có chuyến xe nào trong ngày {selectedDate}.</span>
          )}
          <span className="text-[11px] text-[#6B7770]">Bấm "Nhắc TX" để đẩy lệnh thông báo trực tiếp tới tài xế</span>
        </div>
      </div>

      {/* Modal Gửi lệnh thông báo cho Lái xe */}
      {notifyTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSendNotify}
            className="w-full max-w-md bg-white rounded-xl border border-[#D4DCD7] shadow-xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-[#F4F8FC] border-b border-[#DCE6F2] flex items-center justify-between">
              <div>
                <div className="text-[14px] font-semibold text-[#1B2420]">Gửi lệnh thông báo cho lái xe</div>
                <div className="text-[11.5px] text-[#5E6B64]">
                  {notifyTarget.assignedDrv?.ho_ten || 'Tài xế'} · Xe {notifyTarget.v.bien_kiem_soat}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNotifyTarget(null)}
                className="w-7 h-7 rounded hover:bg-[#E7ECE9] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4 text-[#5E6B64]" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-[12.5px]">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setNotifyText(`Nhắc chuẩn bị xe ${notifyTarget.v.bien_kiem_soat} xuất cổng đúng giờ.`)}
                  className="px-2.5 py-1 rounded-md border border-[#D4DCD7] bg-white hover:bg-[#EAF2FB] text-[11.5px] cursor-pointer"
                >
                  Nhắc xuất cổng
                </button>
                <button
                  type="button"
                  onClick={() => setNotifyText(`Báo cáo ngay lý do trễ giờ xe ${notifyTarget.v.bien_kiem_soat} về Phòng 7.`)}
                  className="px-2.5 py-1 rounded-md border border-[#E6BCB5] bg-[#FDF5F4] text-[#8F2E22] text-[11.5px] cursor-pointer"
                >
                  Hỏi lý do trễ
                </button>
                <button
                  type="button"
                  onClick={() => setNotifyText(`Bố trí đưa xe ${notifyTarget.v.bien_kiem_soat} đi đăng kiểm / bảo dưỡng định kỳ.`)}
                  className="px-2.5 py-1 rounded-md border border-[#E5D3A8] bg-[#FFFDF5] text-[#855B14] text-[11.5px] cursor-pointer"
                >
                  Nhắc BD/ĐK
                </button>
              </div>
              <textarea
                rows={3}
                required
                value={notifyText}
                onChange={(e) => setNotifyText(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420] text-[12.5px] focus:outline-none focus:border-[#1D5B9B]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNotifyTarget(null)}
                  className="h-8 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[#2C3E35] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={sending}
                  className="h-8 px-3.5 rounded-lg bg-[#1D5B9B] hover:bg-[#164B82] text-white font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{sending ? 'Đang gửi...' : 'Gửi ngay'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
