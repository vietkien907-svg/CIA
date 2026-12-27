import ExcelJS from 'exceljs';

const FONT_NAME = 'Times New Roman';

const STATUS_LABELS = {
  CHO_LD_DON_VI: 'Chờ LĐ đơn vị xác nhận',
  CHO_BAN_GIAM_DOC: 'Chờ Ban Giám đốc ký',
  DA_DUYET_CHO_XEP: 'Đã duyệt · Chờ P7 xếp xe',
  DA_BAN_HANH: 'Đã ban hành Lệnh',
  DANG_THUC_HIEN: 'Đang thực hiện',
  HOAN_THANH: 'Hoàn tất',
  BI_TU_CHOI: 'Trả lại / Từ chối',
  SAN_SANG: 'Sẵn sàng',
  DANG_CHAY: 'Đang công tác',
  BAO_DUONG: 'Đang bảo dưỡng',
};

function todayVnString() {
  const d = new Date();
  return `Bắc Ninh, ngày ${String(d.getDate()).padStart(2, '0')} tháng ${String(d.getMonth() + 1).padStart(2, '0')} năm ${d.getFullYear()}`;
}

export function buildReportDefinition(reportId, scopeLabel, datasets) {
  const { summary = [], fuel = [], assignments = [], vehicles = [], requests = [], budgetRows = [] } = datasets;

  if (reportId === 'monthly_fuel_matrix') {
    const yearMatch = String(scopeLabel || '').match(/\d{4}/);
    const targetYear = yearMatch ? yearMatch[0] : String(new Date().getFullYear());
    const monthKeys = Array.from({ length: 12 }, (_, i) => `m${i + 1}`);
    const monthTotals = Object.fromEntries(monthKeys.map((k) => [k, 0]));
    let grandCost = 0;
    let grandLit = 0;

    const rows = vehicles.map((v, idx) => {
      const myBills = fuel.filter((f) => {
        const matchVeh = f.ma_xe === v.ma_xe || f.bien_kiem_soat === v.bien_kiem_soat;
        const matchYear = !f.ngay_do || String(f.ngay_do).startsWith(targetYear);
        return matchVeh && matchYear;
      });
      const perMonth = Object.fromEntries(monthKeys.map((k) => [k, 0]));
      let vehCost = 0;
      let vehLit = 0;
      myBills.forEach((f) => {
        const m = Number(String(f.ngay_do || '').slice(5, 7));
        const cost = Number(f.thanh_tien || 0);
        const lit = Number(f.so_lit || 0);
        if (m >= 1 && m <= 12) {
          perMonth[`m${m}`] += cost;
          monthTotals[`m${m}`] += cost;
        }
        vehCost += cost;
        vehLit += lit;
      });
      grandCost += vehCost;
      grandLit += vehLit;
      return {
        stt: idx + 1,
        bks: v.bien_kiem_soat,
        type: v.loai_xe,
        ...perMonth,
        totalLit: Number(vehLit.toFixed(1)),
        totalCost: vehCost,
      };
    });

    return {
      sheetName: `TongHop_12Thang_${targetYear}`,
      title: `BẢNG TỔNG HỢP HÓA ĐƠN NHIÊN LIỆU THEO 12 THÁNG NĂM ${targetYear}`,
      subtitle: `Tự động gom chứng từ từng xe vào đúng cột tháng · Phạm vi: ${scopeLabel}`,
      columns: [
        { header: 'STT', key: 'stt', width: 5, align: 'center' },
        { header: 'Biển kiểm soát', key: 'bks', width: 14, align: 'center' },
        { header: 'Chủng loại xe', key: 'type', width: 24, align: 'left' },
        ...monthKeys.map((k, idx) => ({
          header: `T${idx + 1}`,
          key: k,
          width: 12,
          align: 'right',
          numFmt: '#,##0',
        })),
        { header: 'Tổng lít', key: 'totalLit', width: 11, align: 'right', numFmt: '#,##0.0' },
        { header: 'Tổng năm (VNĐ)', key: 'totalCost', width: 17, align: 'right', numFmt: '#,##0' },
      ],
      rows,
      totalRow: {
        stt: '',
        bks: 'TỔNG CỘNG',
        type: `Toàn đội (${vehicles.length} xe)`,
        ...monthTotals,
        totalLit: Number(grandLit.toFixed(1)),
        totalCost: grandCost,
      },
    };
  }

  if (reportId === 'budget_forecast') {
    const sumKm = budgetRows.reduce((s, r) => s + Number(r.km || 0), 0);
    const sumLit = budgetRows.reduce((s, r) => s + Number(r.liters || 0), 0);
    const sumFuel = budgetRows.reduce((s, r) => s + Number(r.fuelCost || 0), 0);
    const sumMaint = budgetRows.reduce((s, r) => s + Number(r.maintCost || 0), 0);
    const sumReserve = budgetRows.reduce((s, r) => s + Number(r.reserveCost || 0), 0);
    const sumTotal = budgetRows.reduce((s, r) => s + Number(r.totalCost || 0), 0);
    return {
      sheetName: 'UocTinh_KinhPhi',
      title: 'BẢNG TÍNH TOÁN ƯỚC LƯỢNG KINH PHÍ ĐỘI XE',
      subtitle: `Kỳ thống kê: ${scopeLabel}`,
      columns: [
        { header: 'STT', key: 'stt', width: 6, align: 'center' },
        { header: 'Biển kiểm soát', key: 'bks', width: 15, align: 'center' },
        { header: 'Chủng loại xe', key: 'type', width: 25, align: 'left' },
        { header: 'Km ước tính', key: 'km', width: 13, align: 'right', numFmt: '#,##0' },
        { header: 'Lít ước tính', key: 'liters', width: 13, align: 'right', numFmt: '#,##0.0' },
        { header: 'Kinh phí nhiên liệu (VNĐ)', key: 'fuelCost', width: 20, align: 'right', numFmt: '#,##0' },
        { header: 'Bảo dưỡng & ĐK (VNĐ)', key: 'maintCost', width: 19, align: 'right', numFmt: '#,##0' },
        { header: 'Dự phòng (VNĐ)', key: 'reserveCost', width: 17, align: 'right', numFmt: '#,##0' },
        { header: 'Tổng ước tính (VNĐ)', key: 'totalCost', width: 20, align: 'right', numFmt: '#,##0' },
      ],
      rows: budgetRows.map((r, idx) => ({
        stt: idx + 1,
        bks: r.bien_kiem_soat,
        type: r.loai_xe,
        km: r.km,
        liters: r.liters,
        fuelCost: r.fuelCost,
        maintCost: r.maintCost,
        reserveCost: r.reserveCost,
        totalCost: r.totalCost,
      })),
      totalRow: {
        stt: '',
        bks: 'TỔNG CỘNG',
        type: `Toàn đội xe (${budgetRows.length} xe)`,
        km: sumKm,
        liters: sumLit,
        fuelCost: sumFuel,
        maintCost: sumMaint,
        reserveCost: sumReserve,
        totalCost: sumTotal,
      },
    };
  }

  if (reportId === 'fuel_audit') {
    const totalLit = fuel.reduce((s, f) => s + Number(f.so_lit || 0), 0);
    const totalNorm = fuel.reduce((s, f) => s + Number(f.dinh_muc_du_kien || 0), 0);
    const totalCost = fuel.reduce((s, f) => s + Number(f.thanh_tien || 0), 0);
    return {
      sheetName: 'DoiSoat_NhienLieu',
      title: 'BÁO CÁO ĐỊNH MỨC VÀ ĐỐI SOÁT NHIÊN LIỆU',
      subtitle: `Phạm vi: ${scopeLabel}`,
      columns: [
        { header: 'STT', key: 'stt', width: 7, align: 'center' },
        { header: 'Ngày đổ', key: 'ngay', width: 14, align: 'center' },
        { header: 'Biển kiểm soát', key: 'bks', width: 16, align: 'center' },
        { header: 'Thực đổ (L)', key: 'lit', width: 14, align: 'right', numFmt: '#,##0.0' },
        { header: 'Định mức (L)', key: 'norm', width: 14, align: 'right', numFmt: '#,##0.0' },
        { header: 'Chênh lệch (%)', key: 'diff', width: 15, align: 'right' },
        { header: 'Thành tiền (VNĐ)', key: 'cost', width: 20, align: 'right', numFmt: '#,##0' },
        { header: 'Ghi chú', key: 'note', width: 26, align: 'left' },
      ],
      rows: fuel.map((f, idx) => ({
        stt: idx + 1,
        ngay: f.ngay_do || '',
        bks: f.bien_kiem_soat || '',
        lit: Number(f.so_lit || 0),
        norm: Number(f.dinh_muc_du_kien || 0),
        diff: f.chenh_lech_pct > 0 ? `+${f.chenh_lech_pct}%` : `${f.chenh_lech_pct}%`,
        cost: Number(f.thanh_tien || 0),
        note: f.ghi_chu || '',
      })),
      totalRow: {
        stt: '',
        ngay: 'TỔNG CỘNG',
        bks: `${fuel.length} lượt`,
        lit: totalLit,
        norm: totalNorm,
        diff: '',
        cost: totalCost,
        note: '',
      },
    };
  }

  if (reportId === 'dispatch_log') {
    const totalKm = assignments.reduce((s, a) => s + Number(a.tong_km_gps || 0), 0);
    return {
      sheetName: 'BangKe_LenhDieuXe',
      title: 'BẢNG KÊ LỆNH ĐIỀU XE VÀ HÀNH TRÌNH CÔNG TÁC',
      subtitle: `Phạm vi: ${scopeLabel}`,
      columns: [
        { header: 'STT', key: 'stt', width: 7, align: 'center' },
        { header: 'Số lệnh', key: 'so_lenh', width: 16, align: 'center' },
        { header: 'Biển kiểm soát', key: 'bks', width: 16, align: 'center' },
        { header: 'Lái xe', key: 'driver', width: 22, align: 'left' },
        { header: 'Đơn vị sử dụng', key: 'unit', width: 24, align: 'left' },
        { header: 'Nội dung công tác', key: 'content', width: 30, align: 'left' },
        { header: 'Km GPS', key: 'km', width: 13, align: 'right', numFmt: '#,##0.00' },
        { header: 'Trạng thái', key: 'status', width: 18, align: 'left' },
      ],
      rows: assignments.map((a, idx) => ({
        stt: idx + 1,
        so_lenh: a.so_lenh || '',
        bks: a.bien_kiem_soat || '',
        driver: a.ten_lai_xe || '',
        unit: a.ten_don_vi || '',
        content: a.noi_dung_cong_tac || '',
        km: Number(a.tong_km_gps || 0),
        status: STATUS_LABELS[a.trang_thai] || a.trang_thai || '',
      })),
      totalRow: {
        stt: '',
        so_lenh: 'TỔNG CỘNG',
        bks: `${assignments.length} lệnh`,
        driver: '',
        unit: '',
        content: '',
        km: totalKm,
        status: '',
      },
    };
  }

  if (reportId === 'inspection_due') {
    return {
      sheetName: 'TheoDoi_DangKiem',
      title: 'DANH SÁCH PHƯƠNG TIỆN THEO DÕI ĐĂNG KIỂM VÀ BẢO DƯỠNG',
      subtitle: `Phạm vi: ${scopeLabel}`,
      columns: [
        { header: 'STT', key: 'stt', width: 7, align: 'center' },
        { header: 'Biển kiểm soát', key: 'bks', width: 16, align: 'center' },
        { header: 'Loại xe', key: 'type', width: 24, align: 'left' },
        { header: 'Số chỗ', key: 'seats', width: 11, align: 'center', numFmt: '#,##0' },
        { header: 'Định mức (L/100km)', key: 'norm', width: 18, align: 'right', numFmt: '#,##0.0' },
        { header: 'Thiết bị GPS', key: 'iot', width: 18, align: 'center' },
        { header: 'Hạn đăng kiểm', key: 'exp', width: 16, align: 'center' },
        { header: 'Trạng thái', key: 'status', width: 18, align: 'left' },
      ],
      rows: vehicles.map((v, idx) => ({
        stt: idx + 1,
        bks: v.bien_kiem_soat || '',
        type: v.loai_xe || '',
        seats: Number(v.so_cho || 0),
        norm: Number(v.dinh_muc || 0),
        iot: v.ma_thiet_bi_iot || '—',
        exp: v.han_dang_kiem || '',
        status: STATUS_LABELS[v.trang_thai] || v.trang_thai || '',
      })),
      totalRow: {
        stt: '',
        bks: 'TỔNG CỘNG',
        type: `${vehicles.length} phương tiện`,
        seats: vehicles.reduce((s, v) => s + Number(v.so_cho || 0), 0),
        norm: '',
        iot: '',
        exp: '',
        status: '',
      },
    };
  }

  if (reportId === 'approval_status') {
    return {
      sheetName: 'TinhHinh_TrinhKy',
      title: 'BÁO CÁO TÌNH HÌNH TRÌNH KÝ ĐỀ NGHỊ SỬ DỤNG XE',
      subtitle: `Phạm vi: ${scopeLabel}`,
      columns: [
        { header: 'STT', key: 'stt', width: 7, align: 'center' },
        { header: 'Số phiếu', key: 'code', width: 16, align: 'center' },
        { header: 'Đơn vị', key: 'unit', width: 24, align: 'left' },
        { header: 'Người đề nghị', key: 'user', width: 22, align: 'left' },
        { header: 'Nội dung công tác', key: 'content', width: 32, align: 'left' },
        { header: 'Quy mô', key: 'size', width: 16, align: 'center' },
        { header: 'Thời gian đi', key: 'time', width: 18, align: 'center' },
        { header: 'Trạng thái ký', key: 'status', width: 24, align: 'left' },
      ],
      rows: requests.map((r, idx) => ({
        stt: idx + 1,
        code: r.so_phieu || '',
        unit: r.ten_don_vi || '',
        user: r.nguoi_de_nghi || '',
        content: r.noi_dung_cong_tac || '',
        size: `${r.so_xe || 1} xe · ${r.so_cho || 0} chỗ`,
        time: r.tg_di_du_kien || '',
        status: STATUS_LABELS[r.trang_thai] || r.trang_thai || '',
      })),
      totalRow: {
        stt: '',
        code: 'TỔNG CỘNG',
        unit: `${requests.length} phiếu`,
        user: '',
        content: '',
        size: `${requests.reduce((s, r) => s + Number(r.so_xe || 1), 0)} xe`,
        time: '',
        status: '',
      },
    };
  }

  // Default: fleet_summary
  const totals = summary.reduce(
    (acc, r) => ({
      trips: acc.trips + Number(r.so_chuyen || 0),
      km: acc.km + Number(r.tong_km_gps || 0),
      liters: acc.liters + Number(r.tong_lit_xang || 0),
      cost: acc.cost + Number(r.tong_tien_xang || 0),
    }),
    { trips: 0, km: 0, liters: 0, cost: 0 }
  );

  return {
    sheetName: 'TongHop_DoiXe',
    title: 'BÁO CÁO TỔNG HỢP HOẠT ĐỘNG TOÀN ĐỘI XE CÔNG VỤ',
    subtitle: `Phạm vi: ${scopeLabel}`,
    columns: [
      { header: 'STT', key: 'stt', width: 7, align: 'center' },
      { header: 'Biển kiểm soát', key: 'bks', width: 18, align: 'center' },
      { header: 'Loại phương tiện', key: 'type', width: 26, align: 'left' },
      { header: 'Số chuyến', key: 'trips', width: 13, align: 'right', numFmt: '#,##0' },
      { header: 'Tổng km GPS', key: 'km', width: 16, align: 'right', numFmt: '#,##0.00' },
      { header: 'Tổng lít xăng (L)', key: 'liters', width: 18, align: 'right', numFmt: '#,##0.0' },
      { header: 'Chi phí nhiên liệu (VNĐ)', key: 'cost', width: 24, align: 'right', numFmt: '#,##0' },
    ],
    rows: summary.map((s, idx) => ({
      stt: idx + 1,
      bks: s.bien_kiem_soat || '',
      type: s.loai_xe || '',
      trips: Number(s.so_chuyen || 0),
      km: Number(s.tong_km_gps || 0),
      liters: Number(s.tong_lit_xang || 0),
      cost: Number(s.tong_tien_xang || 0),
    })),
    totalRow: {
      stt: '',
      bks: 'TỔNG CỘNG',
      type: `Toàn đội xe (${summary.length} phương tiện)`,
      trips: totals.trips,
      km: totals.km,
      liters: totals.liters,
      cost: totals.cost,
    },
  };
}

export async function exportAdministrativeXlsx({ reportId, scopeLabel, filename, datasets }) {
  const def = buildReportDefinition(reportId, scopeLabel, datasets);
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Hệ thống Quản lý Phương tiện Công vụ';
  wb.created = new Date();

  const ws = wb.addWorksheet(def.sheetName, {
    pageSetup: {
      paperSize: 9, // A4
      orientation: def.columns.length >= 7 ? 'landscape' : 'portrait',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.6, header: 0.3, footer: 0.3 },
    },
  });

  const colCount = def.columns.length;
  const midCol = Math.max(3, Math.floor(colCount / 2));

  ws.columns = def.columns.map((c) => ({ key: c.key, width: c.width }));

  // Row 1-3: Vietnamese Administrative Header (Nghị định 30/2020/NĐ-CP)
  ws.mergeCells(1, 1, 1, midCol);
  ws.mergeCells(1, midCol + 1, 1, colCount);
  ws.getCell(1, 1).value = 'BỘ CÔNG AN';
  ws.getCell(1, 1).font = { name: FONT_NAME, size: 11, bold: false };
  ws.getCell(1, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.getCell(1, midCol + 1).value = 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM';
  ws.getCell(1, midCol + 1).font = { name: FONT_NAME, size: 11, bold: true };
  ws.getCell(1, midCol + 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(2, 1, 2, midCol);
  ws.mergeCells(2, midCol + 1, 2, colCount);
  ws.getCell(2, 1).value = 'HỌC VIỆN KỸ THUẬT VÀ CÔNG NGHỆ AN NINH';
  ws.getCell(2, 1).font = { name: FONT_NAME, size: 11, bold: true };
  ws.getCell(2, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.getCell(2, midCol + 1).value = 'Độc lập - Tự do - Hạnh phúc';
  ws.getCell(2, midCol + 1).font = { name: FONT_NAME, size: 11, bold: true, underline: true };
  ws.getCell(2, midCol + 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.mergeCells(3, 1, 3, midCol);
  ws.mergeCells(3, midCol + 1, 3, colCount);
  ws.getCell(3, 1).value = 'PHÒNG HẬU CẦN (PHÒNG 7)';
  ws.getCell(3, 1).font = { name: FONT_NAME, size: 10, bold: true };
  ws.getCell(3, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  ws.getCell(3, midCol + 1).value = todayVnString();
  ws.getCell(3, midCol + 1).font = { name: FONT_NAME, size: 11, italic: true };
  ws.getCell(3, midCol + 1).alignment = { horizontal: 'center', vertical: 'middle' };

  // Row 5-6: Report Title & Subtitle
  ws.mergeCells(5, 1, 5, colCount);
  ws.getCell(5, 1).value = def.title;
  ws.getCell(5, 1).font = { name: FONT_NAME, size: 14, bold: true, color: { argb: 'FF1F4E34' } };
  ws.getCell(5, 1).alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(5).height = 24;

  ws.mergeCells(6, 1, 6, colCount);
  ws.getCell(6, 1).value = def.subtitle;
  ws.getCell(6, 1).font = { name: FONT_NAME, size: 11, italic: true };
  ws.getCell(6, 1).alignment = { horizontal: 'center', vertical: 'middle' };

  // Row 8: Table Header
  const headerRowIdx = 8;
  const headerRow = ws.getRow(headerRowIdx);
  headerRow.height = 26;
  const thinBorder = {
    top: { style: 'thin', color: { argb: 'FFB7C4BD' } },
    left: { style: 'thin', color: { argb: 'FFB7C4BD' } },
    bottom: { style: 'thin', color: { argb: 'FFB7C4BD' } },
    right: { style: 'thin', color: { argb: 'FFB7C4BD' } },
  };

  def.columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: 'FF1F4E34' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEBF1ED' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder;
  });

  // Data Rows
  let curRow = headerRowIdx + 1;
  def.rows.forEach((r) => {
    const row = ws.getRow(curRow);
    row.height = 22;
    def.columns.forEach((col, i) => {
      const cell = row.getCell(i + 1);
      cell.value = r[col.key];
      cell.font = { name: FONT_NAME, size: 11 };
      cell.alignment = { horizontal: col.align || 'left', vertical: 'middle', wrapText: true };
      if (col.numFmt && typeof r[col.key] === 'number') {
        cell.numFmt = col.numFmt;
      }
      cell.border = thinBorder;
    });
    curRow += 1;
  });

  // Summary Footer Row
  if (def.totalRow) {
    const totRow = ws.getRow(curRow);
    totRow.height = 24;
    def.columns.forEach((col, i) => {
      const cell = totRow.getCell(i + 1);
      const val = def.totalRow[col.key];
      cell.value = val;
      cell.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: 'FF1B2420' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEBF1ED' } };
      cell.alignment = { horizontal: col.align || 'left', vertical: 'middle' };
      if (col.numFmt && typeof val === 'number') {
        cell.numFmt = col.numFmt;
      }
      cell.border = thinBorder;
    });
    curRow += 1;
  }

  // Signature Block (3 columns: Người lập biểu | Trưởng Phòng 7 | Ban Giám đốc)
  const sigStart = curRow + 2;
  const third = Math.max(2, Math.floor(colCount / 3));
  const c1End = third;
  const c2Start = third + 1;
  const c2End = Math.min(colCount - 1, third * 2);
  const c3Start = c2End + 1;

  ws.mergeCells(sigStart, 1, sigStart, c1End);
  ws.mergeCells(sigStart, c2Start, sigStart, c2End);
  ws.mergeCells(sigStart, c3Start, sigStart, colCount);

  ws.getCell(sigStart, 1).value = 'NGƯỜI LẬP BIỂU';
  ws.getCell(sigStart, c2Start).value = 'TRƯỞNG PHÒNG HẬU CẦN (P7)';
  ws.getCell(sigStart, c3Start).value = 'BAN GIÁM ĐỐC DUYỆT';
  [1, c2Start, c3Start].forEach((c) => {
    ws.getCell(sigStart, c).font = { name: FONT_NAME, size: 11, bold: true };
    ws.getCell(sigStart, c).alignment = { horizontal: 'center', vertical: 'middle' };
  });

  ws.mergeCells(sigStart + 1, 1, sigStart + 1, c1End);
  ws.mergeCells(sigStart + 1, c2Start, sigStart + 1, c2End);
  ws.mergeCells(sigStart + 1, c3Start, sigStart + 1, colCount);
  [1, c2Start, c3Start].forEach((c) => {
    ws.getCell(sigStart + 1, c).value = '(Ký, ghi rõ họ tên)';
    ws.getCell(sigStart + 1, c).font = { name: FONT_NAME, size: 10, italic: true };
    ws.getCell(sigStart + 1, c).alignment = { horizontal: 'center', vertical: 'middle' };
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportAdministrativePdf({ reportId, scopeLabel, datasets }) {
  const def = buildReportDefinition(reportId, scopeLabel, datasets);
  const fmtVal = (val, col) => {
    if (val === null || val === undefined || val === '') return '';
    if (typeof val === 'number') {
      if (col.numFmt === '#,##0.00') return val.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      if (col.numFmt === '#,##0.0') return val.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      return val.toLocaleString('vi-VN');
    }
    return String(val);
  };

  const thead = `<tr>${def.columns.map((c) => `<th>${c.header}</th>`).join('')}</tr>`;
  const tbody = def.rows
    .map(
      (r) =>
        `<tr>${def.columns
          .map((c) => `<td style="text-align:${c.align || 'left'}">${fmtVal(r[c.key], c)}</td>`)
          .join('')}</tr>`
    )
    .join('');
  const tfoot = def.totalRow
    ? `<tr class="total-row">${def.columns
        .map((c) => `<td style="text-align:${c.align || 'left'}">${fmtVal(def.totalRow[c.key], c)}</td>`)
        .join('')}</tr>`
    : '';

  const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${def.title}</title>
  <style>
    @page { size: A4 ${def.columns.length >= 7 ? 'landscape' : 'portrait'}; margin: 14mm; }
    body { font-family: "Times New Roman", serif; color: #111; font-size: 12pt; margin: 0; }
    .gov-header { display: flex; justify-content: space-between; text-align: center; margin-bottom: 18px; }
    .gov-left, .gov-right { width: 48%; }
    .bold { font-weight: bold; }
    .italic { font-style: italic; }
    .underline { text-decoration: underline; }
    h1 { text-align: center; font-size: 14pt; color: #1F4E34; margin: 12px 0 4px; text-transform: uppercase; }
    .subtitle { text-align: center; font-style: italic; margin-bottom: 14px; font-size: 11pt; }
    table { width: 100%; border-collapse: collapse; font-size: 10.5pt; }
    th, td { border: 1px solid #444; padding: 6px 8px; }
    th { background: #EBF1ED; color: #1F4E34; font-weight: bold; text-align: center; }
    .total-row td { background: #EBF1ED; font-weight: bold; }
    .signatures { display: flex; justify-content: space-between; text-align: center; margin-top: 28px; page-break-inside: avoid; }
    .sig-col { width: 32%; }
    .sig-note { font-style: italic; font-size: 10.5pt; margin-top: 2px; }
  </style>
</head>
<body>
  <div class="gov-header">
    <div class="gov-left">
      <div>BỘ CÔNG AN</div>
      <div class="bold">HỌC VIỆN KỸ THUẬT VÀ CÔNG NGHỆ AN NINH</div>
      <div class="bold" style="font-size:11pt">PHÒNG HẬU CẦN (PHÒNG 7)</div>
    </div>
    <div class="gov-right">
      <div class="bold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
      <div class="bold underline">Độc lập - Tự do - Hạnh phúc</div>
      <div class="italic" style="margin-top:4px;font-size:11pt">${todayVnString()}</div>
    </div>
  </div>
  <h1>${def.title}</h1>
  <div class="subtitle">${def.subtitle}</div>
  <table>
    <thead>${thead}</thead>
    <tbody>${tbody}${tfoot}</tbody>
  </table>
  <div class="signatures">
    <div class="sig-col"><div class="bold">NGƯỜI LẬP BIỂU</div><div class="sig-note">(Ký, ghi rõ họ tên)</div></div>
    <div class="sig-col"><div class="bold">TRƯỞNG PHÒNG HẬU CẦN (P7)</div><div class="sig-note">(Ký, ghi rõ họ tên)</div></div>
    <div class="sig-col"><div class="bold">BAN GIÁM ĐỐC DUYỆT</div><div class="sig-note">(Ký, đóng dấu)</div></div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=1024,height=760');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}
