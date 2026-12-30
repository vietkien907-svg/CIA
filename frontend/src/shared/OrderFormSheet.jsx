import React, { useState } from 'react';
import { Printer, FileDown, Maximize2, X, CheckCircle2, Clock } from 'lucide-react';
import { printVehicleOrderForm, downloadVehicleOrderWord } from './printOrderForm';

function formatGioNgay(dtStr) {
  if (!dtStr) return '..... giờ ..... ngày ..../..../........';
  const cleaned = String(dtStr).replace('T', ' ').trim();
  const m = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
  if (!m) return cleaned;
  const [, yyyy, mm, dd, hh, mi] = m;
  return `${hh}:${mi} ngày ${dd}/${mm}/${yyyy}`;
}

function pad2(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n || '01');
  return String(num).padStart(2, '0');
}

function SignatureBox({ title, subtitle, approval }) {
  const signed = Boolean(approval?.nguoi_duyet);
  return (
    <div className="flex flex-col items-center text-center px-2 py-2.5 rounded-lg bg-[#FCFDFC] border border-dashed border-[#D6DFDA]">
      <div className="font-bold text-[12px] sm:text-[13.5px] uppercase text-[#111] leading-snug">
        {title}
      </div>
      {subtitle && (
        <div className="italic text-[11px] sm:text-[12px] text-[#444] mt-0.5">{subtitle}</div>
      )}
      <div className="my-2.5 min-h-[34px] flex items-center justify-center">
        {signed ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E3EFFB] border border-[#A8C7E8] text-[#164B82] text-[11px] font-sans font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Đã ký duyệt</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F5F7F6] border border-[#D4E3F3] text-[#6B7770] text-[10.5px] font-sans">
            <Clock className="w-3 h-3" />
            <span>Chờ ký</span>
          </span>
        )}
      </div>
      <div className="font-bold text-[12.5px] sm:text-[14px] text-[#111] min-h-[20px]">
        {signed ? approval.nguoi_duyet : '..............................'}
      </div>
    </div>
  );
}

/**
 * Hiển thị Biểu mẫu LỆNH ĐIỀU XE chuẩn 1:1 dạng giấy hành chính rõ nét,
 * tự co giãn hiển thị đầy đủ 100% nội dung trên cả điện thoại (375px) và máy tính để duyệt.
 */
export default function OrderFormSheet({
  request = {},
  order = null,
  titleLabel = 'Biểu mẫu Đề nghị & Lệnh điều xe (Chuẩn T07)',
  showToolbar = true,
}) {
  const [fullscreen, setFullscreen] = useState(false);

  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();

  const o = order || request.orders?.[0] || {};
  const approvals = request.approvals || [];

  const unitAppr = approvals.find((a) => a.cap_duyet === 'LD_DON_VI' && a.ket_qua !== 'TU_CHOI');
  const dirAppr = approvals.find((a) => a.cap_duyet === 'BAN_GIAM_DOC' && a.ket_qua !== 'TU_CHOI');
  const p7StaffAppr = approvals.find((a) => a.cap_duyet === 'PHONG_7');
  const p7LeaderAppr = approvals.find((a) => a.cap_duyet === 'LD_PHONG_7' && a.ket_qua !== 'TU_CHOI');

  const donVi = request.ten_don_vi || o.ten_don_vi || '';
  const nguoiDeNghi = request.nguoi_de_nghi || '';
  const donViNguoi = [donVi, nguoiDeNghi].filter(Boolean).join(' — ') || '....................................';
  const sdt = request.so_dien_thoai_lien_he || '....................';
  const noiDung = request.noi_dung_cong_tac || o.noi_dung_cong_tac || '............................................................';
  const soXe = pad2(request.so_xe ?? 1);
  const soCho = pad2(request.so_cho ?? 7);
  const soNguoi = pad2(request.so_nguoi ?? 1);
  const tgDi = formatGioNgay(request.tg_di_du_kien || o.khung_gio_bat_dau);
  const tgVe = formatGioNgay(request.tg_ve_du_kien || o.khung_gio_ket_thuc);
  const loTrinhDi = request.lo_trinh_di || o.lo_trinh_di || '................................................';
  const loTrinhVe = request.lo_trinh_ve || o.lo_trinh_ve || '................................................';

  const hasAssignment = Boolean(o.bien_kiem_soat || o.ten_lai_xe || o.ma_xe);
  const tgDiDuocDuyet = o.tg_di_thuc_te || (hasAssignment ? (o.khung_gio_bat_dau || request.tg_di_du_kien) : '');
  const tgVeDuocDuyet = o.tg_ve_thuc_te || (hasAssignment ? (request.tg_ve_du_kien || o.khung_gio_ket_thuc) : '');
  const isCompleted = o.trang_thai === 'HOAN_THANH' || Number(o.tong_km_gps) > 0;
  const loTrinhThucTe = hasAssignment
    ? `${loTrinhDi}; ${loTrinhVe}.`
    : '....................................................................................';

  const paperBody = (
    <div
      className="bg-white text-[#111] border border-[#CBD5CF] rounded-xl shadow-xs p-4 sm:p-8 mx-auto max-w-[820px]"
      style={{ fontFamily: '"Times New Roman", Georgia, serif' }}
    >
      {/* Quốc hiệu & Tiêu ngữ chuẩn NĐ30 */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pb-3 border-b border-[#E5EAE7] text-center">
        <div className="sm:col-span-5">
          <div className="text-[12px] sm:text-[13px] tracking-wide">BỘ CÔNG AN</div>
          <div className="text-[12.5px] sm:text-[13.5px] font-bold">HỌC VIỆN KT&amp;CN AN NINH</div>
          <div className="w-24 border-b border-[#111] mx-auto mt-1" />
        </div>
        <div className="sm:col-span-7">
          <div className="text-[12px] sm:text-[13.5px] font-bold">
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
          </div>
          <div className="text-[12.5px] sm:text-[13.5px] font-bold">
            Độc lập - Tự do - Hạnh phúc
          </div>
          <div className="w-40 border-b border-[#111] mx-auto mt-1" />
        </div>
      </div>

      {/* Ngày tháng */}
      <div className="text-right italic text-[12.5px] sm:text-[14px] mt-2.5 text-[#222]">
        Bắc Ninh, ngày {day} tháng {month} năm {year}
      </div>

      {/* Tiêu đề chính */}
      <div className="text-center mt-2 mb-4">
        <div className="text-[18px] sm:text-[21px] font-bold uppercase tracking-wide text-[#111]">
          LỆNH ĐIỀU XE
        </div>
        <div className="text-[13.5px] sm:text-[15px] mt-0.5">
          Kính gửi: <span className="font-semibold">Ban Giám đốc</span>
        </div>
      </div>

      {/* PHẦN I: ĐỀ NGHỊ SỬ DỤNG XE Ô TÔ */}
      <div className="space-y-2 text-[13.5px] sm:text-[15px] leading-relaxed">
        <div className="font-bold uppercase text-[14px] sm:text-[15.5px] text-[#164B82] border-b border-[#D4E3F3] pb-1">
          I. ĐỀ NGHỊ SỬ DỤNG XE Ô TÔ
        </div>

        <div>
          <span className="font-semibold">1. Đơn vị / Người sử dụng xe:</span>{' '}
          <span className="font-semibold text-[#111]">{donViNguoi}</span>
          {' · '}
          <span className="font-semibold">SĐT:</span> {sdt}
        </div>

        <div>
          <span className="font-semibold">2. Nội dung công tác:</span>{' '}
          <span>{noiDung}</span>
        </div>

        <div className="grid grid-cols-3 gap-2 bg-[#F7FAFD] border border-[#E2EBF4] rounded-lg px-3 py-2 text-[13px] sm:text-[14.5px]">
          <div>
            3. Đề xuất: <strong>{soXe} xe</strong>
          </div>
          <div>
            4. Số chỗ: <strong>{soCho} chỗ</strong>
          </div>
          <div>
            5. Số người: <strong>{soNguoi}</strong>
          </div>
        </div>

        <div className="bg-[#F7FAFD] border border-[#E2EBF4] rounded-lg px-3 py-2 space-y-1 text-[13px] sm:text-[14.5px]">
          <div className="font-semibold">6. Thời gian thực hiện:</div>
          <div className="pl-3">
            - Đi: <strong>{tgDi}</strong>
          </div>
          <div className="pl-3">
            - Về T07: <strong>{tgVe}</strong>
          </div>
        </div>

        <div className="bg-[#F7FAFD] border border-[#E2EBF4] rounded-lg px-3 py-2 space-y-1 text-[13px] sm:text-[14.5px]">
          <div className="font-semibold">7. Lộ trình công tác:</div>
          <div className="pl-3">
            - Lộ trình đưa đi: <strong>{loTrinhDi}</strong>
          </div>
          <div className="pl-3">
            - Lộ trình đưa về: <strong>{loTrinhVe}</strong>
          </div>
        </div>

        <div className="italic pt-1 pl-2 sm:pl-6">
          Kính đề nghị Ban Giám đốc xem xét, phê duyệt./.
        </div>

        {/* Chữ ký Phần I */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <SignatureBox title="BAN GIÁM ĐỐC" subtitle="(Duyệt)" approval={dirAppr} />
          <SignatureBox title="Lãnh đạo Đơn vị" subtitle="(Ký, ghi rõ họ tên)" approval={unitAppr} />
        </div>
      </div>

      {/* Đường kẻ ngăn cách Phần I và Phần II */}
      <hr className="my-5 border-t-2 border-[#1B2420]" />

      {/* PHẦN II: DUYỆT ĐIỀU XE */}
      <div className="space-y-2 text-[13.5px] sm:text-[15px] leading-relaxed">
        <div className="font-bold uppercase text-[14px] sm:text-[15.5px] text-[#164B82] border-b border-[#D4E3F3] pb-1 flex flex-wrap items-center justify-between gap-2">
          <span>II. DUYỆT ĐIỀU XE</span>
          {o.so_lenh && (
            <span className="text-[12px] font-sans font-bold px-2.5 py-0.5 rounded-full bg-[#EAF2FB] border border-[#C2D8EE] text-[#164B82]">
              Số lệnh: {o.so_lenh}
            </span>
          )}
        </div>

        <div className="italic text-[13px] sm:text-[14.5px]">
          Ban Giám đốc duyệt điều động, sử dụng xe và lái xe phục vụ công tác theo đề nghị, cụ thể:
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-[#F7FAFD] border border-[#E2EBF4] rounded-lg px-3 py-2.5 text-[13px] sm:text-[14.5px]">
          <div>
            1. Họ và tên lái xe:{' '}
            <strong>{o.ten_lai_xe || '................................'}</strong>
          </div>
          <div>
            2. Loại xe: <strong>{o.loai_xe || '..........................'}</strong>
          </div>
          <div>
            3. Biển kiểm soát:{' '}
            <strong className="text-[#164B82]">{o.bien_kiem_soat || '........................'}</strong>
          </div>
          <div>
            4. Loại nhiên liệu:{' '}
            <strong>{o.loai_nhien_lieu || '........................'}</strong>
          </div>
        </div>

        <div>
          <span className="font-semibold">5. Thời gian duyệt:</span> Đi:{' '}
          <strong>{tgDiDuocDuyet ? formatGioNgay(tgDiDuocDuyet) : '..... giờ ..... ngày ..../..../....'}</strong>
          {' · '}Về:{' '}
          <strong>{tgVeDuocDuyet ? formatGioNgay(tgVeDuocDuyet) : '..... giờ ..... ngày ..../..../....'}</strong>
        </div>

        <div>
          <span className="font-semibold">6. Tổng số km thực hiện:</span>{' '}
          <strong>{isCompleted ? `${o.tong_km_gps} km` : '........ km'}</strong>
          {' · '}HN: <strong>{isCompleted ? o.km_hn ?? 0 : '....'}</strong>
          {' · '}V1: <strong>{isCompleted ? o.km_v1 ?? 0 : '....'}</strong>
          {' · '}V2: <strong>{isCompleted ? o.km_v2 ?? 0 : '....'}</strong>
          {' · '}V3: <strong>{isCompleted ? o.km_v3 ?? 0 : '....'}</strong>
        </div>

        <div>
          <span className="font-semibold">7. Lộ trình thực hiện:</span> {loTrinhThucTe}
        </div>

        {/* Chữ ký Phần II */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <SignatureBox title="LÃNH ĐẠO PHÒNG 7" subtitle="(Ký ban hành lệnh)" approval={p7LeaderAppr} />
          <SignatureBox title="CHỈ HUY ĐỘI XE" subtitle="(Xác nhận điều xe)" approval={p7StaffAppr} />
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="border border-[#C2D8EE] rounded-xl overflow-hidden bg-[#F2F6F4]">
        {showToolbar && (
          <div className="px-3.5 py-2.5 bg-[#EAF2FB] border-b border-[#C2D8EE] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#164B82]">{titleLabel}</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="h-8 px-2.5 rounded-lg border border-[#C2D8EE] bg-white hover:bg-[#F7FAF8] text-[#164B82] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Toàn màn hình</span>
              </button>
              <button
                type="button"
                onClick={() => printVehicleOrderForm(request, o)}
                className="h-8 px-2.5 rounded-lg border border-[#D4DCD7] bg-white hover:bg-[#F4F8FC] text-[#1B2420] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In / PDF</span>
              </button>
              <button
                type="button"
                onClick={() => downloadVehicleOrderWord(request, o)}
                className="h-8 px-2.5 rounded-lg bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Tải Word</span>
              </button>
            </div>
          </div>
        )}
        <div className="p-2.5 sm:p-4">{paperBody}</div>
      </div>

      {/* Modal phóng to toàn màn hình trên điện thoại & máy tính */}
      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-[#1B2420]/60 backdrop-blur-[1px] flex flex-col">
          <div className="h-14 px-4 bg-[#1D5B9B] text-white flex items-center justify-between gap-2 shrink-0">
            <span className="text-[14.5px] font-bold truncate">{titleLabel}</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => downloadVehicleOrderWord(request, o)}
                className="h-8 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Word</span>
              </button>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                aria-label="Đóng xem toàn màn hình"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-[#ECEFEA]">{paperBody}</div>
        </div>
      )}
    </>
  );
}
