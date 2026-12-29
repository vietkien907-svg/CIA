import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Printer, FileDown, Search, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { StatusText } from '../../shared/StatusBadge';
import {
  buildOrderFormHtml,
  printVehicleOrderForm,
  downloadVehicleOrderWord,
} from '../../shared/printOrderForm';

export default function OrderFormsPage({ user }) {
  const [assignments, setAssignments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [asgns, reqs] = await Promise.all([
          apiFetch('/assignments').catch(() => []),
          apiFetch('/requests').catch(() => []),
        ]);
        if (!active) return;
        setAssignments(Array.isArray(asgns) ? asgns : []);
        setRequests(Array.isArray(reqs) ? reqs : []);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  // Ghép Lệnh điều xe với Phiếu đề xuất tương ứng; nếu có phiếu chưa xếp xe vẫn cho xem bản dự thảo biểu mẫu
  const documents = useMemo(() => {
    const reqById = new Map(requests.map((r) => [r.ma_phieu, r]));
    const usedReqIds = new Set();

    const list = assignments.map((a) => {
      const req = reqById.get(a.ma_phieu) || a;
      if (a.ma_phieu) usedReqIds.add(a.ma_phieu);
      return {
        key: `order-${a.ma_lenh}`,
        code: a.so_lenh || req.so_phieu || `LDX-${a.ma_lenh}`,
        bks: a.bien_kiem_soat || 'Chưa xếp xe',
        driver: a.ten_lai_xe || 'Chưa phân công',
        unit: req.ten_don_vi || a.ten_don_vi || 'Học viện KT&CN An ninh',
        content: req.noi_dung_cong_tac || a.noi_dung_cong_tac || '',
        time: a.khung_gio_bat_dau || req.tg_di_du_kien || '',
        status: a.trang_thai,
        request: req,
        order: a,
      };
    });

    // Bổ sung các phiếu đề nghị chưa có lệnh (giúp Cán bộ/Lãnh đạo kiểm soát giấy tờ sớm)
    if (user?.role !== 'LAI_XE') {
      requests.forEach((r) => {
        if (!usedReqIds.has(r.ma_phieu)) {
          list.push({
            key: `req-${r.ma_phieu}`,
            code: r.so_phieu || `PDX-${r.ma_phieu}`,
            bks: 'Chờ xếp xe',
            driver: 'Chưa phân công',
            unit: r.ten_don_vi || '',
            content: r.noi_dung_cong_tac || '',
            time: r.tg_di_du_kien || '',
            status: r.trang_thai,
            request: r,
            order: null,
          });
        }
      });
    }

    return list;
  }, [assignments, requests, user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((d) =>
      `${d.code} ${d.bks} ${d.driver} ${d.unit} ${d.content}`.toLowerCase().includes(q)
    );
  }, [documents, query]);

  const activeDoc = useMemo(() => {
    if (filtered.length === 0) return null;
    return filtered.find((d) => d.key === selectedId) || filtered[0];
  }, [filtered, selectedId]);

  const previewHtml = useMemo(() => {
    if (!activeDoc) return '';
    return buildOrderFormHtml(activeDoc.request, activeDoc.order);
  }, [activeDoc]);

  return (
    <div className="flex flex-col h-full bg-transparent">
      {/* Header */}
      <div className="h-14 px-4 sm:px-6 border-b border-[#E2E7E4] flex items-center justify-between gap-2 bg-white/95 backdrop-blur-xs shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-5 h-5 text-[#1F4E34] shrink-0" />
          <h2 className="text-[16px] sm:text-[18px] font-bold text-[#1B2420] truncate">
            Biểu mẫu Lệnh điều xe
          </h2>
        </div>
        <span className="text-[12px] font-semibold text-[#1D4E35] bg-[#EEF5F1] border border-[#D4E6DC] px-2.5 py-1 rounded-full shrink-0">
          {filtered.length} biểu mẫu
        </span>
      </div>

      {/* Main Responsive Split: Danh sách chọn lệnh + Bản xem biểu mẫu chuẩn 1:1 */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Cột chọn lệnh (trên điện thoại hiện gọn ở trên, cuộn ngang hoặc chọn nhanh) */}
        <div className="lg:w-[340px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E2E7E4] bg-white/95 flex flex-col max-h-[38vh] lg:max-h-none">
          <div className="p-3 border-b border-[#EDF1EE]">
            <div className="relative">
              <Search className="w-4 h-4 text-[#76827B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm số lệnh, biển số, đơn vị..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#D4DCD7] bg-white text-[13px] focus:outline-none focus:border-[#2E6B4E]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {loading ? (
              <div className="p-4 text-center text-[13px] text-[#5E6B64]">Đang tải biểu mẫu...</div>
            ) : filtered.length === 0 ? (
              <div className="p-4 text-center text-[13px] text-[#5E6B64]">
                Chưa có Lệnh điều xe nào trong phạm vi phụ trách.
              </div>
            ) : (
              filtered.map((d) => {
                const isSelected = activeDoc?.key === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setSelectedId(d.key)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EEF5F1] border-[#2E6B4E]'
                        : 'bg-white border-[#E2E7E4] hover:bg-[#F7FAF8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-bold text-[#1D4E35] truncate">{d.code}</span>
                      <StatusText status={d.status} />
                    </div>
                    <div className="text-[12.5px] font-medium text-[#1B2420] mt-1 line-clamp-1">
                      {d.bks} · {d.driver}
                    </div>
                    <div className="text-[11.5px] text-[#5E6B64] mt-0.5 line-clamp-1">
                      {d.unit} · {d.time}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Khung hiển thị Biểu mẫu Lệnh điều xe chuẩn 1:1 để kiểm soát giấy tờ trực tiếp trên điện thoại */}
        <div className="flex-1 min-w-0 flex flex-col bg-[#F3F6F4] overflow-hidden">
          {activeDoc ? (
            <>
              <div className="px-4 py-2.5 bg-white border-b border-[#E2E7E4] flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1.5 text-[12.5px] text-[#1D4E35] font-semibold min-w-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#2E6B4E]" />
                  <span className="truncate">
                    Kiểm soát giấy tờ: {activeDoc.code} ({activeDoc.bks})
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => printVehicleOrderForm(activeDoc.request, activeDoc.order)}
                    className="h-9 px-3 rounded-xl border border-[#D4DCD7] bg-white hover:bg-[#F7F9F8] text-[#1B2420] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadVehicleOrderWord(activeDoc.request, activeDoc.order)}
                    className="h-9 px-3 rounded-xl bg-[#2E6B4E] hover:bg-[#24573F] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>Tải Word</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto p-3 sm:p-5">
                <div className="mx-auto max-w-[820px] bg-white border border-[#D4DCD7] rounded-2xl shadow-sm overflow-hidden">
                  <iframe
                    title={`Biểu mẫu ${activeDoc.code}`}
                    srcDoc={previewHtml}
                    className="w-full h-[640px] sm:h-[820px] border-0 bg-white"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center p-6 text-[13.5px] text-[#5E6B64]">
              Chọn một Lệnh điều xe để kiểm tra biểu mẫu giấy tờ chính thức.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
