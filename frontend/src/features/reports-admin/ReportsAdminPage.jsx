import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { exportAdministrativeXlsx, exportAdministrativePdf } from '../../shared/reportExport';

const REPORT_TYPES = [
  {
    id: 'fleet_summary',
    title: 'Tổng hợp hoạt động toàn đội xe',
    desc: 'Số chuyến, tổng km GPS, lượng xăng tiêu thụ và chi phí theo từng phương tiện',
    prefix: 'TongHop_DoiXe',
  },
  {
    id: 'fuel_audit',
    title: 'Báo cáo định mức & đối soát nhiên liệu',
    desc: 'So sánh thực đổ với định mức chuẩn, lọc các trường hợp vượt ngưỡng cảnh báo',
    prefix: 'DoiSoat_NhienLieu',
  },
  {
    id: 'dispatch_log',
    title: 'Bảng kê lệnh điều xe & hành trình GPS',
    desc: 'Chi tiết lệnh điều xe đã ban hành, lái xe phụ trách và quãng đường chốt GPS',
    prefix: 'BangKe_LenhDieuXe',
  },
  {
    id: 'inspection_due',
    title: 'Danh sách phương tiện sắp đến hạn đăng kiểm · bảo dưỡng',
    desc: 'Theo dõi lịch kiểm định an toàn kỹ thuật và bảo dưỡng định kỳ đội xe',
    prefix: 'Han_DangKiem_BaoDuong',
  },
  {
    id: 'approval_status',
    title: 'Tình hình trình ký đề nghị sử dụng xe các đơn vị',
    desc: 'Thống kê tiến độ xác nhận LĐ đơn vị, Ban Giám đốc ký và Phòng 7 xếp xe',
    prefix: 'TinhHinh_TrinhKy',
  },
];

const SCOPE_OPTIONS = [
  { id: 'T12_2026_ALL', label: 'Tháng 12 · 2026 · Tất cả các đơn vị', tag: 'T12_2026' },
  { id: 'Q4_2026_ALL', label: 'Quý IV · 2026 · Tất cả các đơn vị', tag: 'Q4_2026' },
  { id: 'Y2026_ALL', label: 'Năm 2026 · Tất cả các đơn vị', tag: '2026' },
];

const STORAGE_KEY = 'fleet_recent_exports_v2';

function loadRecentExports() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return [
    {
      id: 'seed-1',
      time: '25/12 15:20',
      filename: 'TongHop_DoiXe_T12_2026.xlsx',
      reportId: 'fleet_summary',
      scopeLabel: SCOPE_OPTIONS[0].label,
      format: 'XLSX',
    },
    {
      id: 'seed-2',
      time: '20/12 09:40',
      filename: 'DoiSoat_NhienLieu_Q4_2026.pdf',
      reportId: 'fuel_audit',
      scopeLabel: SCOPE_OPTIONS[1].label,
      format: 'PDF',
    },
  ];
}

function formatNowShort() {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${mi}`;
}

export default function ReportsAdminPage() {
  const [tab, setTab] = useState('export');
  const [datasets, setDatasets] = useState({
    summary: [],
    fuel: [],
    assignments: [],
    vehicles: [],
    requests: [],
  });
  const [selectedReport, setSelectedReport] = useState(REPORT_TYPES[0].id);
  const [scope, setScope] = useState(SCOPE_OPTIONS[0].id);
  const [format, setFormat] = useState('XLSX');
  const [recentExports, setRecentExports] = useState(() => loadRecentExports());
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    Promise.all([
      apiFetch('/reports/summary').catch(() => ({ byVehicle: [] })),
      apiFetch('/fuel').catch(() => []),
      apiFetch('/assignments').catch(() => []),
      apiFetch('/vehicles').catch(() => []),
      apiFetch('/requests').catch(() => []),
    ]).then(([sumRes, fuelRes, assignRes, vehRes, reqRes]) => {
      setDatasets({
        summary: sumRes?.byVehicle || [],
        fuel: Array.isArray(fuelRes) ? fuelRes : [],
        assignments: Array.isArray(assignRes) ? assignRes : [],
        vehicles: Array.isArray(vehRes) ? vehRes : [],
        requests: Array.isArray(reqRes) ? reqRes : [],
      });
    });
  }, []);

  const summary = datasets.summary;

  const totals = useMemo(() => {
    return summary.reduce(
      (acc, r) => ({
        trips: acc.trips + Number(r.so_chuyen || 0),
        km: acc.km + Number(r.tong_km_gps || 0),
        liters: acc.liters + Number(r.tong_lit_xang || 0),
        cost: acc.cost + Number(r.tong_tien_xang || 0),
      }),
      { trips: 0, km: 0, liters: 0, cost: 0 }
    );
  }, [summary]);

  async function runExport(reportId, scopeLabel, filename, fmt) {
    setExporting(true);
    try {
      if (fmt === 'PDF') {
        exportAdministrativePdf({ reportId, scopeLabel, datasets });
      } else {
        await exportAdministrativeXlsx({ reportId, scopeLabel, filename, datasets });
      }
      setNotice(`Đã xuất biểu mẫu chuẩn hành chính: ${filename}`);
    } finally {
      setExporting(false);
    }
  }

  async function handleExport() {
    const rep = REPORT_TYPES.find((r) => r.id === selectedReport) || REPORT_TYPES[0];
    const sc = SCOPE_OPTIONS.find((s) => s.id === scope) || SCOPE_OPTIONS[0];
    const ext = format === 'PDF' ? 'pdf' : 'xlsx';
    const filename = `${rep.prefix}_${sc.tag}.${ext}`;

    await runExport(rep.id, sc.label, filename, format);

    const entry = {
      id: `${Date.now()}`,
      time: formatNowShort(),
      filename,
      reportId: rep.id,
      scopeLabel: sc.label,
      format,
    };
    const next = [entry, ...recentExports].slice(0, 8);
    setRecentExports(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-6 border-b border-[#E2E7E4] flex items-center justify-between bg-white shrink-0">
        <h2 className="text-[19px] font-semibold text-[#1B2420]">Xuất báo cáo</h2>
        {tab === 'summary' && (
          <button
            disabled={exporting}
            onClick={() =>
              runExport(
                'fleet_summary',
                SCOPE_OPTIONS[0].label,
                `TongHop_DoiXe_${SCOPE_OPTIONS[0].tag}.xlsx`,
                'XLSX'
              )
            }
            className="h-9 px-3.5 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] disabled:opacity-50 text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Xuất Excel (.xlsx)</span>
          </button>
        )}
      </div>

      {/* Underline tabs */}
      <div className="px-6 border-b border-[#E2E7E4] flex gap-6 bg-white shrink-0">
        <button
          onClick={() => setTab('export')}
          className={`py-3 text-[13.5px] border-b-2 cursor-pointer ${
            tab === 'export'
              ? 'border-[#275D3E] text-[#1F4E34] font-semibold'
              : 'border-transparent text-[#5E6B64] hover:text-[#1B2420]'
          }`}
        >
          Xuất báo cáo
        </button>
        <button
          onClick={() => setTab('summary')}
          className={`py-3 text-[13.5px] border-b-2 cursor-pointer ${
            tab === 'summary'
              ? 'border-[#275D3E] text-[#1F4E34] font-semibold'
              : 'border-transparent text-[#5E6B64] hover:text-[#1B2420]'
          }`}
        >
          Bảng tổng hợp đội xe ({summary.length})
        </button>
      </div>

      <div className="p-6 space-y-6 overflow-y-auto">
        {notice && (
          <div className="bg-[#F4F8F5] border border-[#B7D3C2] text-[#1F4E34] px-4 py-2.5 rounded-lg text-[13px]">
            {notice}
          </div>
        )}

        {tab === 'export' && (
          <div className="max-w-[860px] space-y-6">
            {/* Radio-card selector */}
            <div className="space-y-2.5">
              <div className="text-[13.5px] font-semibold text-[#1B2420]">Chọn loại báo cáo (Biểu mẫu chuẩn hành chính)</div>
              <div className="space-y-2">
                {REPORT_TYPES.map((rep) => {
                  const active = selectedReport === rep.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => setSelectedReport(rep.id)}
                      className={`w-full text-left px-4 py-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-4 ${
                        active
                          ? 'bg-[#F7FAF8] border-[#275D3E] ring-1 ring-[#275D3E]/20'
                          : 'bg-white border-[#E2E7E4] hover:bg-[#F9FBFA]'
                      }`}
                    >
                      <div>
                        <div className={`text-[13.5px] ${active ? 'font-semibold text-[#1F4E34]' : 'font-medium text-[#1B2420]'}`}>
                          {rep.title}
                        </div>
                        <div className="text-[12px] text-[#5E6B64] mt-0.5">{rep.desc}</div>
                      </div>
                      <span
                        className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                          active ? 'border-[#275D3E]' : 'border-[#C5CFC9]'
                        }`}
                      >
                        {active && <span className="w-2 h-2 rounded-full bg-[#275D3E]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inline export controls bar */}
            <div className="flex flex-wrap items-end gap-3 pt-1">
              <div className="flex-1 min-w-[240px]">
                <label className="block text-[12px] text-[#5E6B64] mb-1">Phạm vi</label>
                <select
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#275D3E]"
                >
                  {SCOPE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-[180px]">
                <label className="block text-[12px] text-[#5E6B64] mb-1">Định dạng</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#275D3E]"
                >
                  <option value="XLSX">Excel (.xlsx)</option>
                  <option value="PDF">PDF (Bản in A4)</option>
                </select>
              </div>
              <button
                disabled={exporting}
                onClick={handleExport}
                className="h-9 px-5 rounded-lg bg-[#275D3E] hover:bg-[#1E4A31] disabled:opacity-50 text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{exporting ? 'Đang xuất...' : 'Xuất'}</span>
              </button>
            </div>

            {/* Recent Exports History */}
            <div className="space-y-2.5 pt-2">
              <div className="text-[13.5px] font-semibold text-[#1B2420]">Đã xuất gần đây</div>
              <div className="border border-[#E2E7E4] rounded-lg divide-y divide-[#EDF1EE] bg-white">
                {recentExports.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-[#F9FBFA] text-[13px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-[12.5px] text-[#5E6B64] whitespace-nowrap">{item.time}</span>
                      <FileText className="w-4 h-4 text-[#5E6B64] shrink-0" />
                      <span className="text-[#1B2420] font-medium truncate">{item.filename}</span>
                    </div>
                    <button
                      onClick={() =>
                        runExport(
                          item.reportId || 'fleet_summary',
                          item.scopeLabel || SCOPE_OPTIONS[0].label,
                          item.filename,
                          item.format || 'XLSX'
                        )
                      }
                      title="Tải lại"
                      className="p-1.5 rounded-md text-[#5E6B64] hover:text-[#1F4E34] hover:bg-[#EBF1ED] cursor-pointer shrink-0"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'summary' && (
          <div className="border border-[#E2E7E4] rounded-lg overflow-x-auto bg-white">
            <table className="w-full min-w-[640px] text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                  <th className="py-2.5 px-4">Biển kiểm soát</th>
                  <th className="py-2.5 px-4">Loại xe</th>
                  <th className="py-2.5 px-4 text-right">Số chuyến</th>
                  <th className="py-2.5 px-4 text-right">Tổng km GPS</th>
                  <th className="py-2.5 px-4 text-right">Tổng lít xăng</th>
                  <th className="py-2.5 px-4 text-right">Chi phí nhiên liệu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {summary.map((s) => (
                  <tr key={s.bien_kiem_soat} className="hover:bg-[#F9FBFA]">
                    <td className="py-3 px-4 font-semibold text-[#1F4E34]">{s.bien_kiem_soat}</td>
                    <td className="py-3 px-4">{s.loai_xe}</td>
                    <td className="py-3 px-4 text-right">{s.so_chuyen}</td>
                    <td className="py-3 px-4 text-right font-semibold">{Number(s.tong_km_gps).toFixed(2)} km</td>
                    <td className="py-3 px-4 text-right">{s.tong_lit_xang} L</td>
                    <td className="py-3 px-4 text-right">{Number(s.tong_tien_xang).toLocaleString('vi-VN')} đ</td>
                  </tr>
                ))}
              </tbody>
              {summary.length > 0 && (
                <tfoot>
                  <tr className="bg-[#EBF1ED] text-[#1B2420] font-semibold border-t border-[#DCE3DF]">
                    <td colSpan={2} className="py-2.5 px-4">
                      Toàn đội xe · {summary.length} phương tiện
                    </td>
                    <td className="py-2.5 px-4 text-right">{totals.trips}</td>
                    <td className="py-2.5 px-4 text-right">{totals.km.toFixed(2)} km</td>
                    <td className="py-2.5 px-4 text-right">{totals.liters.toFixed(1)} L</td>
                    <td className="py-2.5 px-4 text-right">{totals.cost.toLocaleString('vi-VN')} đ</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
