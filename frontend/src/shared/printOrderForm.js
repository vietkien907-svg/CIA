// Biểu mẫu chính thức: LỆNH ĐIỀU XE — Học viện KT&CN An ninh (khớp 1:1 mẫu gốc)

function todayDateParts() {
  const d = new Date();
  return {
    day: String(d.getDate()).padStart(2, '0'),
    month: String(d.getMonth() + 1).padStart(2, '0'),
    year: d.getFullYear(),
  };
}

function formatGioNgay(dtStr) {
  if (!dtStr) return '..... giờ ..... ngày ..../..../........';
  const cleaned = String(dtStr).replace('T', ' ').trim();
  const m = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
  if (!m) return cleaned;
  const [, yyyy, mm, dd, hh, mi] = m;
  return `giờ ${hh}:${mi} ngày ${dd}/${mm}/${yyyy}`;
}

function pad2(n) {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n || '');
  return String(num).padStart(2, '0');
}

export function buildOrderFormHtml(request = {}, order = null) {
  const { day, month, year } = todayDateParts();
  const o = order || request.orders?.[0] || {};
  const approvals = request.approvals || [];

  const unitAppr = approvals.find((a) => a.cap_duyet === 'LD_DON_VI' && a.ket_qua !== 'TU_CHOI');
  const dirAppr = approvals.find((a) => a.cap_duyet === 'BAN_GIAM_DOC' && a.ket_qua !== 'TU_CHOI');
  const p7StaffAppr = approvals.find((a) => a.cap_duyet === 'PHONG_7');
  const p7LeaderAppr = approvals.find((a) => a.cap_duyet === 'LD_PHONG_7' && a.ket_qua !== 'TU_CHOI');

  const donVi = request.ten_don_vi || o.ten_don_vi || '';
  const nguoiDeNghi = request.nguoi_de_nghi || '';
  const donViNguoi = [donVi, nguoiDeNghi].filter(Boolean).join(' - ') || '........................';
  const sdt = request.so_dien_thoai_lien_he || '....................';
  const noiDung = request.noi_dung_cong_tac || o.noi_dung_cong_tac || '................................................................';
  const soXe = pad2(request.so_xe ?? 1);
  const soCho = pad2(request.so_cho ?? 7);
  const soNguoi = pad2(request.so_nguoi ?? 1);
  const tgDi = formatGioNgay(request.tg_di_du_kien || o.khung_gio_bat_dau);
  const tgVe = formatGioNgay(request.tg_ve_du_kien || o.khung_gio_ket_thuc);
  const loTrinhDi = request.lo_trinh_di || o.lo_trinh_di || '................................................';
  const loTrinhVe = request.lo_trinh_ve || o.lo_trinh_ve || '................................................';

  const hasAssignment = Boolean(o.bien_kiem_soat || o.ten_lai_xe || o.ma_xe);
  const laiXe = o.ten_lai_xe ? `<strong>${o.ten_lai_xe}</strong>` : '........................................';
  const loaiXe = o.loai_xe ? `<strong>${o.loai_xe}</strong>` : '...................................';
  const bks = o.bien_kiem_soat ? `<strong>${o.bien_kiem_soat}</strong>` : '.................................';
  const nhienLieu = o.loai_nhien_lieu ? `<strong>${o.loai_nhien_lieu}</strong>` : '...................................';

  const tgDiDuocDuyet = o.tg_di_thuc_te || (hasAssignment ? (o.khung_gio_bat_dau || request.tg_di_du_kien) : '');
  const tgVeDuocDuyet = o.tg_ve_thuc_te || (hasAssignment ? (request.tg_ve_du_kien || o.khung_gio_ket_thuc) : '');
  const tgDiThucTe = tgDiDuocDuyet ? formatGioNgay(tgDiDuocDuyet) : '..... giờ ..... ngày ..../..../........';
  const tgVeThucTe = tgVeDuocDuyet ? formatGioNgay(tgVeDuocDuyet) : '..... giờ ..... ngày ..../..../........';

  const isCompleted = o.trang_thai === 'HOAN_THANH' || Number(o.tong_km_gps) > 0;
  const tongKm = isCompleted ? `<strong>${o.tong_km_gps}</strong>` : '............';
  const kmHn = isCompleted ? String(o.km_hn ?? 0) : '.........';
  const kmV1 = isCompleted ? String(o.km_v1 ?? 0) : '..........';
  const kmV2 = isCompleted ? String(o.km_v2 ?? 0) : '........';
  const kmV3 = isCompleted ? String(o.km_v3 ?? 0) : '.......';
  const loTrinhThucTe = hasAssignment
    ? `${loTrinhDi}; ${loTrinhVe}./.`
    : '....................................................................................................../.';

  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Lệnh điều xe - ${o.so_lenh || request.so_phieu || 'T07'}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm 20mm; }
    body {
      font-family: "Times New Roman", Times, serif;
      font-size: 13pt;
      line-height: 1.45;
      color: #000;
      margin: 0;
    }
    .header-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
    .header-table td { vertical-align: top; text-align: center; }
    .bold { font-weight: bold; }
    .italic { font-style: italic; }
    .short-rule {
      width: 90px;
      border-bottom: 1px solid #000;
      margin: 2px auto 0;
    }
    .moto-rule {
      width: 175px;
      border-bottom: 1px solid #000;
      margin: 2px auto 0;
    }
    .date-line {
      text-align: right;
      font-style: italic;
      margin: 8px 10px 8px 0;
      font-size: 13pt;
    }
    .doc-title {
      text-align: center;
      font-size: 15pt;
      font-weight: bold;
      margin: 6px 0 6px;
      text-transform: uppercase;
    }
    .kinh-gui {
      text-align: center;
      font-size: 13pt;
      margin-bottom: 12px;
    }
    .sec-title {
      font-size: 13pt;
      font-weight: bold;
      text-transform: uppercase;
      margin: 8px 0 6px;
    }
    .row { margin: 4px 0; text-align: justify; }
    .tri-table { width: 100%; border-collapse: collapse; margin: 4px 0; }
    .tri-table td { padding: 0; vertical-align: top; }
    .time-table { border-collapse: collapse; margin: 4px 0; }
    .time-table td { padding: 1px 10px 1px 0; vertical-align: top; }
    .indent { padding-left: 28px; }
    .sig-two {
      width: 100%;
      border-collapse: collapse;
      margin-top: 8px;
      page-break-inside: avoid;
    }
    .sig-two td {
      width: 50%;
      text-align: center;
      vertical-align: top;
    }
    .sig-space { height: 58px; }
    .sig-name { font-weight: bold; }
    .divider {
      border: 0;
      border-top: 1px solid #000;
      margin: 22px 0 12px;
    }
  </style>
</head>
<body>
  <table class="header-table" width="100%" cellspacing="0" cellpadding="0">
    <tr>
      <td width="40%" align="center" style="width:40%; text-align:center;">
        <div>BỘ CÔNG AN</div>
        <div class="bold" style="white-space:nowrap;">HỌC VIỆN KT&amp;CN AN NINH</div>
        <div class="short-rule"></div>
      </td>
      <td width="60%" align="center" style="width:60%; text-align:center;">
        <div class="bold" style="white-space:nowrap; font-size:12.5pt;">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
        <div class="bold">Độc lập - Tự do - Hạnh phúc</div>
        <div class="moto-rule"></div>
      </td>
    </tr>
  </table>

  <div class="date-line">Bắc Ninh, ngày ${day} tháng ${month} năm ${year}</div>

  <div class="doc-title">LỆNH ĐIỀU XE</div>
  <div class="kinh-gui">Kính gửi: Ban Giám đốc</div>

  <div class="sec-title">I. ĐỀ NGHỊ SỬ DỤNG XE Ô TÔ</div>
  <div class="row">1. Đơn vị/Người sử dụng xe: ${donViNguoi}; Số điện thoại: ${sdt};</div>
  <div class="row">2. Nội dung công tác: ${noiDung}</div>
  <table class="tri-table">
    <tr>
      <td style="width:36%;">3. Tôi xin đề xuất: ${soXe} xe;</td>
      <td style="width:34%;">4. Số chỗ ngồi: ${soCho};</td>
      <td style="width:30%;">5. Số người đi: ${soNguoi};</td>
    </tr>
  </table>
  <table class="time-table">
    <tr>
      <td style="width:115px;">6. Thời gian:</td>
      <td style="width:85px;">Đi:</td>
      <td>${tgDi};</td>
    </tr>
    <tr>
      <td></td>
      <td>Về T07:</td>
      <td>${tgVe};</td>
    </tr>
  </table>
  <div class="row">7. Lộ trình:</div>
  <div class="row">- Lộ trình đưa đi: ${loTrinhDi};</div>
  <div class="row">- Lộ trình đưa về: ${loTrinhVe}.</div>
  <div class="row indent">Kính đề nghị Ban Giám đốc xem xét, phê duyệt./.</div>

  <table class="sig-two" width="100%" cellspacing="0" cellpadding="4">
    <tr>
      <td width="50%" align="center" style="width:50%; text-align:center; padding:0 12px;">
        <div class="bold">BAN GIÁM ĐỐC</div>
        <div class="bold italic">(Duyệt)</div>
        <div class="sig-space"></div>
        <div class="sig-name">${dirAppr ? dirAppr.nguoi_duyet : ''}</div>
      </td>
      <td width="50%" align="center" style="width:50%; text-align:center; padding:0 12px;">
        <div class="bold">Lãnh đạo Đơn vị</div>
        <div class="italic">(Ký, ghi rõ họ tên)</div>
        <div class="sig-space"></div>
        <div class="sig-name">${unitAppr ? unitAppr.nguoi_duyet : ''}</div>
      </td>
    </tr>
  </table>

  <hr class="divider" />

  <div class="sec-title">II. DUYỆT ĐIỀU XE${o.so_lenh ? ` (Số lệnh: ${o.so_lenh})` : ''}</div>
  <div class="row">Ban Giám đốc duyệt điều động, sử dụng xe và lái xe phục vụ công tác theo đề nghị, cụ thể:</div>
  <div class="row">1. Họ và tên lái xe: ${laiXe}; &nbsp;&nbsp; 2. Loại xe: ${loaiXe};</div>
  <div class="row">3. BKS: ${bks}; &nbsp;&nbsp; 4. Loại nhiên liệu: ${nhienLieu};</div>
  <div class="row">5. Thời gian: đi: ${tgDiThucTe}; Về: ${tgVeThucTe};</div>
  <div class="row">6. Tổng số km thực hiện: ${tongKm} (km); HN: ${kmHn}; V1: ${kmV1}; V2: ${kmV2}; V3: ${kmV3};</div>
  <div class="row">7. Lộ trình: ${loTrinhThucTe}</div>

  <table class="sig-two" width="100%" cellspacing="0" cellpadding="4" style="margin-top:16px;">
    <tr>
      <td width="50%" align="center" style="width:50%; text-align:center; padding:0 12px;">
        <div class="bold">LÃNH ĐẠO PHÒNG 7</div>
        <div class="sig-space"></div>
        <div class="sig-name">${p7LeaderAppr ? p7LeaderAppr.nguoi_duyet : ''}</div>
      </td>
      <td width="50%" align="center" style="width:50%; text-align:center; padding:0 12px;">
        <div class="bold">CHỈ HUY ĐỘI XE</div>
        <div class="sig-space"></div>
        <div class="sig-name">${p7StaffAppr ? p7StaffAppr.nguoi_duyet : ''}</div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function printVehicleOrderForm(request, order = null) {
  const html = buildOrderFormHtml(request, order).replace(
    '</body>',
    '<script>window.onload = function() { window.print(); };</script></body>'
  );
  const w = window.open('', '_blank', 'width=900,height=1050');
  if (!w) {
    alert('Trình duyệt đang chặn cửa sổ bật lên (popup). Hãy cho phép popup để in đúng biểu mẫu.');
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

export function downloadVehicleOrderWord(request, order = null) {
  const html = buildOrderFormHtml(request, order);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const code = (order?.so_lenh || request?.so_phieu || 'Lenh_Dieu_Xe').replace(/[^a-zA-Z0-9_-]/g, '_');
  a.href = url;
  a.download = `Lenh_Dieu_Xe_${code}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}
