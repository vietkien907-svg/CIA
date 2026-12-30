import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { StatusText } from '../../shared/StatusBadge';

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'Tất cả trạng thái' },
  { value: 'CHO_LD_DON_VI', label: 'Chờ LĐ đơn vị xác nhận' },
  { value: 'CHO_BAN_GIAM_DOC', label: 'Chờ Ban Giám đốc ký' },
  { value: 'DA_DUYET_CHO_XEP', label: 'Đã duyệt · Chờ CB P7 xếp xe' },
  { value: 'CHO_LD_PHONG_7', label: 'Chờ LĐ Phòng 7 ký ban hành' },
  { value: 'DA_BAN_HANH', label: 'Đã ban hành Lệnh' },
  { value: 'DANG_THUC_HIEN', label: 'Đang thực hiện (Mở GPS)' },
  { value: 'HOAN_THANH', label: 'Hoàn tất' },
  { value: 'DA_HUY', label: 'Đã hủy' },
  { value: 'BI_TU_CHOI', label: 'Trả lại / Từ chối' },
];

export default function DashboardPage({ user, onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [periodFilter, setPeriodFilter] = useState('THANG_12_2026');
  const [statusFilter, setStatusFilter] = useState('ALL');

  async function load() {
    setLoading(true);
    try {
      const res = await apiFetch('/dashboard');
      setData(res);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const unitOptions = useMemo(() => {
    if (!data?.recentRequests) return [];
    return Array.from(new Set(data.recentRequests.map((r) => r.ten_don_vi).filter(Boolean)));
  }, [data]);

  const filteredRequests = useMemo(() => {
    if (!data?.recentRequests) return [];
    return data.recentRequests.filter((r) => {
      if (unitFilter !== 'ALL' && r.ten_don_vi !== unitFilter) return false;
      if (statusFilter !== 'ALL' && r.trang_thai !== statusFilter) return false;
      return true;
    });
  }, [data, unitFilter, statusFilter]);

  if (loading || !data) {
    return <div className="p-6 text-[14px] text-[#5E6B64]">Đang tải dữ liệu tổng quan...</div>;
  }

  const { stats, fuelAlerts, inspectionAlerts } = data;
  const readyPct = stats.vehiclesTotal ? Math.round((stats.vehiclesReady / stats.vehiclesTotal) * 100) : 0;
  const pendingTotal = stats.pendingUnit + stats.pendingDirector + (stats.pendingP7Leader || 0);
  const activePct = stats.vehiclesTotal ? Math.round((stats.activeTrips / stats.vehiclesTotal) * 100) : 0;
  const alertTotal = fuelAlerts.length + inspectionAlerts.length;

  const kpis = [
    { label: 'Tổng số phương tiện', value: `${stats.vehiclesTotal}` },
    { label: 'Xe đang sẵn sàng', value: `${stats.vehiclesReady} · ${readyPct}%` },
    { label: 'Chờ ký (ĐV · BGD · LĐ P7)', value: `${pendingTotal}` },
    { label: 'Đã duyệt · Chờ CB P7 xếp xe', value: `${stats.pendingDispatch}` },
    { label: 'Đang công tác (Mở GPS)', value: `${stats.activeTrips} · ${activePct}%` },
    { label: 'Cảnh báo xăng & đăng kiểm', value: `${alertTotal}` },
  ];

  const totalVehiclesReq = filteredRequests.reduce((acc, r) => acc + Number(r.so_xe || 1), 0);
  const totalPassengersReq = filteredRequests.reduce((acc, r) => acc + Number(r.so_nguoi || 0), 0);

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-6 border-b border-[#DCE6F2] flex items-center justify-between bg-white shrink-0">
        <h2 className="text-[19px] font-semibold text-[#1B2420]">Tổng quan</h2>
        <button
          onClick={load}
          className="h-9 px-3.5 rounded-md border border-[#D5DDD9] bg-white hover:bg-[#F4F8FC] text-[13px] text-[#1B2420] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="p-6 space-y-6 overflow-y-auto">
        {/* 3-column Context Filter Bar matching reference Tổng quan */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[12px] text-[#5E6B64] mb-1">Đơn vị</label>
            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#1D5B9B]"
            >
              <option value="ALL">Tất cả các đơn vị</option>
              {unitOptions.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#5E6B64] mb-1">Kỳ công tác</label>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#1D5B9B]"
            >
              <option value="THANG_12_2026">Tháng 12 · 2026</option>
              <option value="QUY_4_2026">Quý IV · 2026</option>
              <option value="NAM_2026">Cả năm · 2026</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] text-[#5E6B64] mb-1">Trạng thái phiếu</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#1D5B9B]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 2x3 flat white horizontal stat tiles matching reference */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {kpis.map((k) => (
            <div
              key={k.label}
              className="bg-white border border-[#DCE6F2] rounded-lg px-4 py-3.5 flex items-center justify-between"
            >
              <span className="text-[13px] text-[#5E6B64]">{k.label}</span>
              <span className="text-[16px] font-semibold text-[#1B2420]">{k.value}</span>
            </div>
          ))}
        </div>

        {/* Automatic red/amber alerts */}
        {(fuelAlerts.length > 0 || inspectionAlerts.length > 0) && (
          <div className="space-y-2.5">
            {fuelAlerts.map((a) => (
              <div
                key={a.ma_cap}
                className="flex items-center justify-between bg-[#FDF5F4] border border-[#E5B8B1] rounded-lg px-4 py-2.5 text-[13px]"
              >
                <div className="flex items-center gap-2 text-[#B84A39]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Cảnh báo lệch xăng (+{a.chenh_lech_pct}%):</strong> Xe{' '}
                    <strong>{a.bien_kiem_soat}</strong> ({a.loai_xe}) ngày {a.ngay_do} đổ {a.so_lit}L so với định mức{' '}
                    {a.dinh_muc_du_kien}L.
                  </span>
                </div>
                <button
                  onClick={() => onNavigate(user?.role === 'PHONG_7' ? 'assets' : 'reports')}
                  className="text-[#B84A39] underline font-medium ml-4 shrink-0 cursor-pointer"
                >
                  Đối soát
                </button>
              </div>
            ))}
            {inspectionAlerts.map((v) => (
              <div
                key={v.ma_xe}
                className="flex items-center justify-between bg-[#FFFDF7] border border-[#E8DFC8] rounded-lg px-4 py-2.5 text-[13px]"
              >
                <div className="flex items-center gap-2 text-[#9A6B16]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>Sắp đến hạn đăng kiểm:</strong> Xe <strong>{v.bien_kiem_soat}</strong> ({v.loai_xe}) — hạn{' '}
                    <strong>{v.han_dang_kiem}</strong>.
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Recent Requests Table with tinted summary footer */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="text-[14px] font-semibold text-[#1B2420]">
              Tình hình đề nghị sử dụng xe · {filteredRequests.length}
            </div>
            {(unitFilter !== 'ALL' || statusFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setUnitFilter('ALL');
                  setStatusFilter('ALL');
                }}
                className="text-[12.5px] text-[#1D5B9B] hover:underline cursor-pointer"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
          <div className="border border-[#DCE6F2] rounded-lg overflow-x-auto bg-white">
            <table className="w-full min-w-[680px] text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                  <th className="py-2.5 px-4">Số phiếu</th>
                  <th className="py-2.5 px-4">Đơn vị · Người đề nghị</th>
                  <th className="py-2.5 px-4">Nội dung công tác</th>
                  <th className="py-2.5 px-4 text-right">Quy mô</th>
                  <th className="py-2.5 px-4">Thời gian đi – về</th>
                  <th className="py-2.5 px-4">Trạng thái ký</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[#76827B]">
                      Không có phiếu đề nghị nào phù hợp bộ lọc.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((r) => (
                    <tr key={r.ma_phieu} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 font-semibold text-[#164B82]">{r.so_phieu}</td>
                      <td className="py-3 px-4">
                        <div>{r.ten_don_vi}</div>
                        <div className="text-[12px] text-[#5E6B64]">{r.nguoi_de_nghi}</div>
                      </td>
                      <td className="py-3 px-4 max-w-[280px]">{r.noi_dung_cong_tac}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap text-[#1B2420]">
                        {r.so_xe || 1} xe · {r.so_nguoi || 0} người
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#5E6B64]">
                        {r.tg_di_du_kien}
                        <br />→ {r.tg_ve_du_kien}
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={r.trang_thai} note={r.ly_do_tu_choi} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filteredRequests.length > 0 && (
                <tfoot>
                  <tr className="bg-[#EAF2FB] text-[#1B2420] font-semibold border-t border-[#D4E3F3]">
                    <td colSpan={3} className="py-2.5 px-4">
                      Toàn đơn vị · {filteredRequests.length} phiếu
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {totalVehiclesReq} xe · {totalPassengersReq} người
                    </td>
                    <td colSpan={2} className="py-2.5 px-4 text-right text-[12px] text-[#2C3E35] font-normal">
                      {pendingTotal} phiếu đang chờ ký
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
