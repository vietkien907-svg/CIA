import React, { useEffect, useMemo, useState } from 'react';
import { Check, AlertTriangle, Download, Calculator, RefreshCw, Fuel, Eye, X } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { exportAdministrativeXlsx } from '../../shared/reportExport';
import { StickyTableHint } from '../../shared/MobileAccordionCard';

const FUEL_PRICE_STORAGE_KEY = 'fleet_fuel_prices_v1';
const LATEST_PETROLIMEX_V1 = {
  petrol: 18630, // Xăng RON 95-III (Petrolimex Vùng 1 - Kỳ ĐH 24/12/2026)
  diesel: 22350, // Dầu Diesel 0.05S-II (Petrolimex Vùng 1 - Kỳ ĐH 24/12/2026)
  source: 'Petrolimex Vùng 1 (Kỳ 24/12/2026)',
};

function loadSavedFuelPrices() {
  try {
    const raw = localStorage.getItem(FUEL_PRICE_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return LATEST_PETROLIMEX_V1;
}

const KT_STATUS = {
  CHO_QUYET_TOAN: { label: 'Chờ quyết toán', cls: 'text-[#9A6B16]' },
  DA_QUYET_TOAN: { label: 'Đã quyết toán', cls: 'text-[#2B7A4B] font-medium' },
  YEU_CAU_GIAI_TRINH: { label: 'Yêu cầu giải trình', cls: 'text-[#B84A39] font-medium' },
};

function defaultMonthlyKm(vehicle) {
  const seats = Number(vehicle.so_cho || 7);
  if (seats >= 40) return 1800;
  if (seats >= 16) return 1500;
  const lower = String(vehicle.loai_xe || '').toLowerCase();
  if (lower.includes('đặc chủng') || lower.includes('cứu thương')) return 650;
  return 1200;
}

function estimateAutoMaintenance(vehicle, basePerVehicle, projectedKm) {
  const odo = Number(vehicle.so_km_hien_tai || 0);
  const nextOdo = odo + projectedKm;
  const currentBucket = Math.floor(odo / 5000);
  const nextBucket = Math.floor(nextOdo / 5000);
  const crossesMilestone = nextBucket > currentBucket || odo % 5000 >= 4200;
  const nextMilestone = (Math.floor(odo / 5000) + 1) * 5000;
  const isMajor = nextMilestone % 20000 === 0;

  let milestoneFee = 0;
  let milestoneNote = '';
  if (crossesMilestone) {
    milestoneFee = isMajor ? 3200000 : 1500000;
    milestoneNote = `Mốc ${nextMilestone.toLocaleString('vi-VN')} km (${isMajor ? 'bảo dưỡng lớn' : 'thay dầu/lọc'})`;
  }

  const inspectionFee = vehicle.han_dang_kiem && vehicle.han_dang_kiem <= '2027-03-31' ? 540000 : 0;
  return {
    maintCost: Number(basePerVehicle || 0) + milestoneFee + inspectionFee,
    milestoneFee,
    milestoneNote,
    inspectionFee,
  };
}

export default function AccountingPage({ initialTab }) {
  const [tab, setTab] = useState(initialTab || 'forecast');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [fuel, setFuel] = useState([]);
  const [maint, setMaint] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [msg, setMsg] = useState('');

  // Tham số tính toán ước lượng kinh phí tự động theo km (Đội Kế toán - Phòng 7)
  const [forecastMode, setForecastMode] = useState('AUTO_SYNC'); // AUTO_SYNC | ACTUAL_ONLY
  const [forecastMonth, setForecastMonth] = useState('Tháng 01/2027');
  const [savedPriceInit] = useState(() => loadSavedFuelPrices());
  const [petrolPrice, setPetrolPrice] = useState(savedPriceInit.petrol);
  const [dieselPrice, setDieselPrice] = useState(savedPriceInit.diesel);
  const [priceSource, setPriceSource] = useState(savedPriceInit.source);
  const [reservePct, setReservePct] = useState(10);
  const [maintPerVehicle, setMaintPerVehicle] = useState(500000);
  const [kmOverrides, setKmOverrides] = useState({});
  const [previewInvoice, setPreviewInvoice] = useState(null);

  function applyLatestFuelPrices() {
    setPetrolPrice(LATEST_PETROLIMEX_V1.petrol);
    setDieselPrice(LATEST_PETROLIMEX_V1.diesel);
    setPriceSource(LATEST_PETROLIMEX_V1.source);
    try {
      localStorage.setItem(FUEL_PRICE_STORAGE_KEY, JSON.stringify(LATEST_PETROLIMEX_V1));
    } catch {
      // ignore
    }
    setMsg(
      `Đã cập nhật giá xăng dầu hiện tại (${LATEST_PETROLIMEX_V1.source}): Xăng RON 95 = ${LATEST_PETROLIMEX_V1.petrol.toLocaleString('vi-VN')} đ/L · Dầu Diesel 0.05S = ${LATEST_PETROLIMEX_V1.diesel.toLocaleString('vi-VN')} đ/L.`
    );
  }

  function persistFuelPrices(nextPetrol, nextDiesel) {
    const nowLabel = `Cập nhật thủ công (${new Date().toLocaleDateString('vi-VN')})`;
    setPriceSource(nowLabel);
    try {
      localStorage.setItem(
        FUEL_PRICE_STORAGE_KEY,
        JSON.stringify({ petrol: nextPetrol, diesel: nextDiesel, source: nowLabel })
      );
    } catch {
      // ignore
    }
  }

  async function load(showToast = false) {
    const [f, m, v, a] = await Promise.all([
      apiFetch('/fuel'),
      apiFetch('/maintenance'),
      apiFetch('/vehicles'),
      apiFetch('/assignments'),
    ]);
    setFuel(f);
    setMaint(m);
    setVehicles(v);
    setAssignments(a);
    if (showToast) {
      setKmOverrides({});
      setMsg('Đã tự động đồng bộ số km thực tế (GPS + ODO) và tính lại ước tính xăng, bảo dưỡng cho toàn đội xe.');
    }
  }

  useEffect(() => {
    load(false);
  }, []);

  async function settleFuel(id, status, note = '') {
    setMsg('');
    await apiFetch(`/accounting/fuel/${id}/settle`, {
      method: 'POST',
      body: JSON.stringify({ status, note }),
    });
    setMsg(status === 'DA_QUYET_TOAN' ? `Đã duyệt quyết toán chứng từ xăng #${id}.` : `Đã gửi yêu cầu giải trình chứng từ xăng #${id}.`);
    await load(false);
  }

  async function settleMaint(id, status) {
    setMsg('');
    await apiFetch(`/accounting/maintenance/${id}/settle`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    setMsg(`Đã duyệt chi quyết toán bảo dưỡng #${id}.`);
    await load(false);
  }

  const totalFuelCost = useMemo(() => fuel.reduce((s, f) => s + Number(f.thanh_tien || 0), 0), [fuel]);
  const totalMaintCost = useMemo(() => maint.reduce((s, m) => s + Number(m.chi_phi || 0), 0), [maint]);
  const pendingCount = useMemo(
    () =>
      fuel.filter((f) => (f.trang_thai_kt || 'CHO_QUYET_TOAN') !== 'DA_QUYET_TOAN').length +
      maint.filter((m) => (m.trang_thai_kt || 'CHO_QUYET_TOAN') !== 'DA_QUYET_TOAN').length,
    [fuel, maint]
  );

  // Tự động tổng hợp số km đã đi thực tế của từng xe từ GPS + ODO chuyến đi
  const actualKmByVehicle = useMemo(() => {
    const map = {};
    assignments.forEach((a) => {
      const gpsKm = Number(a.tong_km_gps || 0);
      const splitKm = Number(a.km_hn || 0) + Number(a.km_v1 || 0) + Number(a.km_v2 || 0) + Number(a.km_v3 || 0);
      const odoDiff = a.odo_cuoi && a.odo_dau && a.odo_cuoi > a.odo_dau ? Number(a.odo_cuoi) - Number(a.odo_dau) : 0;
      const tripKm = Math.max(gpsKm, splitKm, odoDiff);
      map[a.ma_xe] = Number(((map[a.ma_xe] || 0) + tripKm).toFixed(2));
    });
    return map;
  }, [assignments]);

  const budgetRows = useMemo(() => {
    return vehicles.map((v) => {
      const actualKm = actualKmByVehicle[v.ma_xe] || 0;
      const autoPlannedKm =
        forecastMode === 'ACTUAL_ONLY'
          ? actualKm
          : actualKm > 0
          ? Math.max(defaultMonthlyKm(v), Math.round(actualKm * 1.15))
          : defaultMonthlyKm(v);
      const km = kmOverrides[v.ma_xe] !== undefined ? Number(kmOverrides[v.ma_xe]) : autoPlannedKm;

      const isDiesel =
        String(v.loai_nhien_lieu || '').toLowerCase().includes('diesel') ||
        String(v.loai_nhien_lieu || '').toLowerCase().includes('dầu');
      const unitPrice = isDiesel ? Number(dieselPrice || 0) : Number(petrolPrice || 0);
      const liters = Number(((km * Number(v.dinh_muc || 9.5)) / 100).toFixed(1));
      const fuelCost = Math.round(liters * unitPrice);

      const { maintCost, milestoneNote, inspectionFee } = estimateAutoMaintenance(v, maintPerVehicle, km);
      const reserveCost = Math.round(((fuelCost + maintCost) * Number(reservePct || 0)) / 100);
      const totalCost = fuelCost + maintCost + reserveCost;

      return {
        ...v,
        actualKm,
        km,
        liters,
        unitPrice,
        fuelCost,
        maintCost,
        milestoneNote,
        inspectionFee,
        reserveCost,
        totalCost,
      };
    });
  }, [vehicles, actualKmByVehicle, forecastMode, kmOverrides, petrolPrice, dieselPrice, reservePct, maintPerVehicle]);

  const budgetTotals = useMemo(() => {
    return budgetRows.reduce(
      (acc, r) => ({
        actualKm: acc.actualKm + r.actualKm,
        km: acc.km + r.km,
        liters: acc.liters + r.liters,
        fuelCost: acc.fuelCost + r.fuelCost,
        maintCost: acc.maintCost + r.maintCost,
        reserveCost: acc.reserveCost + r.reserveCost,
        totalCost: acc.totalCost + r.totalCost,
      }),
      { actualKm: 0, km: 0, liters: 0, fuelCost: 0, maintCost: 0, reserveCost: 0, totalCost: 0 }
    );
  }, [budgetRows]);

  const costByVehicle = useMemo(() => {
    return vehicles.map((v) => {
      const fCost = fuel.filter((f) => f.ma_xe === v.ma_xe).reduce((s, f) => s + Number(f.thanh_tien || 0), 0);
      const fLit = fuel.filter((f) => f.ma_xe === v.ma_xe).reduce((s, f) => s + Number(f.so_lit || 0), 0);
      const mCost = maint.filter((m) => m.ma_xe === v.ma_xe).reduce((s, m) => s + Number(m.chi_phi || 0), 0);
      return { ...v, actualKm: actualKmByVehicle[v.ma_xe] || 0, fLit, fCost, mCost, total: fCost + mCost };
    });
  }, [vehicles, fuel, maint, actualKmByVehicle]);

  async function handleExportExcel() {
    if (tab === 'forecast') {
      const safeTag = forecastMonth.replace(/[^a-zA-Z0-9]/g, '_');
      await exportAdministrativeXlsx({
        reportId: 'budget_forecast',
        scopeLabel: `${forecastMonth} · Tự động cập nhật theo km GPS/ODO · ${priceSource}`,
        filename: `UocTinh_KinhPhi_DoiXe_${safeTag}.xlsx`,
        datasets: { budgetRows },
      });
      setMsg(`Đã xuất bảng ước tính kinh phí ${forecastMonth} (.xlsx) chuẩn hành chính.`);
    } else {
      await exportAdministrativeXlsx({
        reportId: 'fuel_audit',
        scopeLabel: 'Đội Kế toán · Quyết toán tháng 12/2026',
        filename: 'QuyetToan_NhienLieu_T12_2026.xlsx',
        datasets: { fuel },
      });
      setMsg('Đã xuất bảng quyết toán nhiên liệu (.xlsx) chuẩn hành chính.');
    }
  }

  async function handleExportMonthly12Excel() {
    await exportAdministrativeXlsx({
      reportId: 'monthly_fuel_matrix',
      scopeLabel: 'Năm 2026 · Toàn đội xe T07',
      filename: 'TongHop_HoaDon_Xang_12Thang_2026.xlsx',
      datasets: { vehicles, fuel },
    });
    setMsg('Đã xuất Excel tổng hợp hóa đơn từng xe theo 12 tháng (T1 → T12) chuẩn NĐ 30!');
  }

  const tabs = [
    { id: 'forecast', label: 'Ước tính kinh phí (Tự động theo km)' },
    { id: 'fuel', label: `Quyết toán nhiên liệu (${fuel.length})` },
    { id: 'maint', label: `Quyết toán bảo dưỡng (${maint.length})` },
    { id: 'by-vehicle', label: `Thống kê chi phí theo xe (${vehicles.length})` },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="h-14 px-6 border-b border-[#E2E7E4] flex items-center justify-between bg-white shrink-0">
        <h2 className="text-[19px] font-semibold text-[#1B2420]">Kế toán & Thống kê chi phí</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={applyLatestFuelPrices}
            className="h-9 px-3 rounded-md border border-[#275D3E] text-[#1F4E34] bg-[#F4F8F5] hover:bg-[#E3EDE7] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Fuel className="w-3.5 h-3.5" />
            <span>Cập nhật giá xăng hiện tại</span>
          </button>
          <button
            onClick={() => load(true)}
            className="h-9 px-3 rounded-md border border-[#D5DDD9] bg-white hover:bg-[#F7F9F8] text-[#1B2420] text-[13px] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Đồng bộ km thực tế</span>
          </button>
          <button
            onClick={handleExportMonthly12Excel}
            className="h-9 px-3 rounded-md border border-[#275D3E] text-[#1F4E34] bg-white hover:bg-[#F4F8F5] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tổng hợp 12 tháng (.xlsx)</span>
          </button>
          <button
            onClick={handleExportExcel}
            className="h-9 px-3.5 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{tab === 'forecast' ? 'Xuất bảng ước tính (.xlsx)' : 'Xuất quyết toán (.xlsx)'}</span>
          </button>
        </div>
      </div>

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
        {msg && (
          <div className="bg-[#F4F8F5] border border-[#B7D3C2] text-[#1F4E34] px-4 py-2.5 rounded-lg text-[13px]">
            {msg}
          </div>
        )}

        {/* 4 Financial KPI Tiles */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3.5 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Ước tính {forecastMonth}</span>
            <span className="text-[15px] font-semibold text-[#1F4E34]">
              {budgetTotals.totalCost.toLocaleString('vi-VN')} đ
            </span>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3.5 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Ước tính nhiên liệu</span>
            <span className="text-[15px] font-semibold text-[#1B2420]">
              {budgetTotals.fuelCost.toLocaleString('vi-VN')} đ
            </span>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3.5 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Ước tính bảo dưỡng · ĐK</span>
            <span className="text-[15px] font-semibold text-[#1B2420]">
              {budgetTotals.maintCost.toLocaleString('vi-VN')} đ
            </span>
          </div>
          <div className="bg-white border border-[#E2E7E4] rounded-lg px-4 py-3.5 flex items-center justify-between">
            <span className="text-[13px] text-[#5E6B64]">Chứng từ chờ quyết toán</span>
            <span className="text-[15px] font-semibold text-[#9A6B16]">{pendingCount}</span>
          </div>
        </div>

        {/* TAB 1: Ước tính kinh phí tự động theo km đã đi + ODO */}
        {tab === 'forecast' && (
          <div className="space-y-5">
            <div className="bg-white border border-[#DCE3DF] rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1F4E34]">
                    <Calculator className="w-4 h-4" />
                    <span>Cấu hình ước tính tự động từ số km đã chạy (GPS / ODO)</span>
                  </div>
                  <div className="text-[12px] text-[#5E6B64] mt-0.5">
                    Nguồn giá nhiên liệu đang áp dụng: <strong className="text-[#1B2420]">{priceSource}</strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[12px]">
                  <button
                    type="button"
                    onClick={() => {
                      setForecastMode('AUTO_SYNC');
                      setKmOverrides({});
                    }}
                    className={`h-8 px-3 rounded-md border cursor-pointer ${
                      forecastMode === 'AUTO_SYNC'
                        ? 'bg-[#E3EDE7] border-[#275D3E] text-[#1F4E34] font-semibold'
                        : 'bg-white border-[#D5DDD9] text-[#5E6B64]'
                    }`}
                  >
                    Ước tính tháng tới (ODO + Kế hoạch)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForecastMode('ACTUAL_ONLY');
                      setKmOverrides({});
                    }}
                    className={`h-8 px-3 rounded-md border cursor-pointer ${
                      forecastMode === 'ACTUAL_ONLY'
                        ? 'bg-[#E3EDE7] border-[#275D3E] text-[#1F4E34] font-semibold'
                        : 'bg-white border-[#D5DDD9] text-[#5E6B64]'
                    }`}
                  >
                    Tính đúng km GPS đã chạy
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-[13px]">
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Kỳ thống kê</label>
                  <select
                    value={forecastMonth}
                    onChange={(e) => setForecastMonth(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] bg-white"
                  >
                    <option value="Tháng 01/2027">Tháng 01/2027</option>
                    <option value="Tháng 02/2027">Tháng 02/2027</option>
                    <option value="Tháng 03/2027">Tháng 03/2027</option>
                    <option value="Quý I/2027">Quý I/2027</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Giá xăng RON 95 (đ/L)</label>
                  <input
                    type="number"
                    step="10"
                    value={petrolPrice}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPetrolPrice(val);
                      persistFuelPrices(val, dieselPrice);
                    }}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] text-right font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Giá dầu Diesel (đ/L)</label>
                  <input
                    type="number"
                    step="10"
                    value={dieselPrice}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDieselPrice(val);
                      persistFuelPrices(petrolPrice, val);
                    }}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] text-right font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Bảo dưỡng cơ bản / xe (đ)</label>
                  <input
                    type="number"
                    step="50000"
                    value={maintPerVehicle}
                    onChange={(e) => setMaintPerVehicle(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] text-right font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Dự phòng phát sinh (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={reservePct}
                    onChange={(e) => setReservePct(Number(e.target.value))}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] text-right font-medium"
                  />
                </div>
              </div>
            </div>

            <StickyTableHint colName="Biển số" />
            <div className="border border-[#E2E7E4] rounded-lg overflow-x-auto bg-white">
              <table className="w-full min-w-[780px] text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                    <th className="sticky left-0 z-10 bg-[#EBF1ED] py-2.5 px-4 border-r border-[#DCE5DF]">Biển số · ODO hiện tại</th>
                    <th className="py-2.5 px-4 text-right">Km đã đi (GPS)</th>
                    <th className="py-2.5 px-4 text-right">Km ước tính</th>
                    <th className="py-2.5 px-4 text-right">Xăng/Dầu ước tính</th>
                    <th className="py-2.5 px-4 text-right">Bảo dưỡng · ĐK (tự động)</th>
                    <th className="py-2.5 px-4 text-right">Dự phòng ({reservePct}%)</th>
                    <th className="py-2.5 px-4 text-right">Tổng ước tính</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {budgetRows.map((r) => (
                    <tr key={r.ma_xe} className="hover:bg-[#F9FBFA]">
                      <td className="sticky left-0 z-10 bg-white py-2.5 px-4 border-r border-[#EDF1EE]">
                        <div className="font-semibold text-[#1F4E34]">{r.bien_kiem_soat} · {r.loai_xe}</div>
                        <div className="text-[11.5px] text-[#5E6B64]">
                          ODO: <strong>{Number(r.so_km_hien_tai || 0).toLocaleString('vi-VN')} km</strong> · Định mức {r.dinh_muc}L/100km
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-medium text-[#1F4E34]">
                        {r.actualKm.toLocaleString('vi-VN')} km
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min="0"
                          step="100"
                          value={r.km}
                          onChange={(e) => setKmOverrides({ ...kmOverrides, [r.ma_xe]: Number(e.target.value) })}
                          className="w-24 h-8 px-2 rounded border border-[#D5DDD9] text-right font-semibold text-[#1B2420]"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="font-medium">{r.fuelCost.toLocaleString('vi-VN')} đ</div>
                        <div className="text-[11px] text-[#5E6B64]">{r.liters.toFixed(1)} L</div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="font-medium">{r.maintCost.toLocaleString('vi-VN')} đ</div>
                        {r.milestoneNote && (
                          <div className="text-[11px] text-[#9A6B16]">{r.milestoneNote}</div>
                        )}
                        {r.inspectionFee > 0 && (
                          <div className="text-[11px] text-[#B84A39]">+540k phí đăng kiểm</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[#5E6B64]">
                        {r.reserveCost.toLocaleString('vi-VN')} đ
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-[#1F4E34]">
                        {r.totalCost.toLocaleString('vi-VN')} đ
                      </td>
                    </tr>
                  ))}
                </tbody>
                {budgetRows.length > 0 && (
                  <tfoot>
                    <tr className="bg-[#EBF1ED] text-[#1B2420] font-semibold border-t border-[#DCE3DF]">
                      <td className="py-2.5 px-4">Tổng ước tính {forecastMonth} · {budgetRows.length} xe</td>
                      <td className="py-2.5 px-4 text-right">{budgetTotals.actualKm.toFixed(1)} km</td>
                      <td className="py-2.5 px-4 text-right">{budgetTotals.km.toLocaleString('vi-VN')} km</td>
                      <td className="py-2.5 px-4 text-right">
                        {budgetTotals.fuelCost.toLocaleString('vi-VN')} đ ({budgetTotals.liters.toFixed(1)} L)
                      </td>
                      <td className="py-2.5 px-4 text-right">{budgetTotals.maintCost.toLocaleString('vi-VN')} đ</td>
                      <td className="py-2.5 px-4 text-right">{budgetTotals.reserveCost.toLocaleString('vi-VN')} đ</td>
                      <td className="py-2.5 px-4 text-right text-[#1F4E34]">
                        {budgetTotals.totalCost.toLocaleString('vi-VN')} đ
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: Quyết toán nhiên liệu */}
        {tab === 'fuel' && (
          <>
          <StickyTableHint colName="Ngày đổ" />
          <div className="border border-[#E2E7E4] rounded-lg overflow-x-auto bg-white">
            <table className="w-full min-w-[720px] text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                  <th className="sticky left-0 z-10 bg-[#EBF1ED] py-2.5 px-4 border-r border-[#DCE5DF]">Ngày đổ</th>
                  <th className="py-2.5 px-4">Biển số</th>
                  <th className="py-2.5 px-4 text-right">Thực đổ / Định mức</th>
                  <th className="py-2.5 px-4 text-right">Chênh lệch</th>
                  <th className="py-2.5 px-4 text-right">Thành tiền</th>
                  <th className="py-2.5 px-4">Trạng thái kế toán</th>
                  <th className="py-2.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {fuel.map((f) => {
                  const st = KT_STATUS[f.trang_thai_kt || 'CHO_QUYET_TOAN'];
                  const overLimit = f.chenh_lech_pct > 15;
                  return (
                    <tr key={f.ma_cap} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 whitespace-nowrap">{f.ngay_do}</td>
                      <td className="py-3 px-4 font-semibold text-[#1F4E34]">{f.bien_kiem_soat}</td>
                      <td className="py-3 px-4 text-right">
                        {f.so_lit}L / {f.dinh_muc_du_kien}L
                      </td>
                      <td className={`py-3 px-4 text-right font-semibold ${overLimit ? 'text-[#B84A39]' : 'text-[#2B7A4B]'}`}>
                        {f.chenh_lech_pct > 0 ? `+${f.chenh_lech_pct}%` : `${f.chenh_lech_pct}%`}
                      </td>
                      <td className="py-3 px-4 text-right font-medium">{Number(f.thanh_tien).toLocaleString('vi-VN')} đ</td>
                      <td className={`py-3 px-4 ${st.cls}`}>{st.label}</td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {f.anh_hoa_don_data && (
                            <button
                              type="button"
                              onClick={() => setPreviewInvoice(f)}
                              className="h-8 px-2.5 rounded-md border border-[#D5DDD9] text-[#1B2420] hover:bg-[#F7F9F8] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Xem hóa đơn</span>
                            </button>
                          )}
                          {(f.trang_thai_kt || 'CHO_QUYET_TOAN') !== 'DA_QUYET_TOAN' ? (
                            <>
                              {overLimit && (
                                <button
                                  onClick={() => settleFuel(f.ma_cap, 'YEU_CAU_GIAI_TRINH', 'Lệch vượt 15% định mức')}
                                  className="h-8 px-2.5 rounded-md border border-[#E5B8B1] text-[#B84A39] hover:bg-[#FDF5F4] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  <span>Giải trình</span>
                                </button>
                              )}
                              <button
                                onClick={() => settleFuel(f.ma_cap, 'DA_QUYET_TOAN')}
                                className="h-8 px-3 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Duyệt chi</span>
                              </button>
                            </>
                          ) : (
                            <span className="text-[12px] text-[#5E6B64]">Đã khóa sổ</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {fuel.length > 0 && (
                <tfoot>
                  <tr className="bg-[#EBF1ED] text-[#1B2420] font-semibold border-t border-[#DCE3DF]">
                    <td colSpan={2} className="py-2.5 px-4">
                      Tổng cộng · {fuel.length} chứng từ
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {fuel.reduce((s, f) => s + Number(f.so_lit || 0), 0).toFixed(1)}L
                    </td>
                    <td />
                    <td className="py-2.5 px-4 text-right">{totalFuelCost.toLocaleString('vi-VN')} đ</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
          </>
        )}

        {/* TAB 3: Quyết toán bảo dưỡng */}
        {tab === 'maint' && (
          <div className="border border-[#E2E7E4] rounded-lg overflow-x-auto bg-white">
            <table className="w-full min-w-[640px] text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                  <th className="py-2.5 px-4">Biển số</th>
                  <th className="py-2.5 px-4">Hạng mục · Nội dung</th>
                  <th className="py-2.5 px-4">Ngày làm</th>
                  <th className="py-2.5 px-4 text-right">Chi phí</th>
                  <th className="py-2.5 px-4">Trạng thái</th>
                  <th className="py-2.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {maint.map((m) => {
                  const st = KT_STATUS[m.trang_thai_kt || 'CHO_QUYET_TOAN'];
                  return (
                    <tr key={m.ma_bao_duong} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 font-semibold text-[#1F4E34]">{m.bien_kiem_soat}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#1B2420]">{m.loai_hang_muc}</div>
                        <div className="text-[12px] text-[#5E6B64]">{m.noi_dung}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">{m.ngay_lam}</td>
                      <td className="py-3 px-4 text-right font-medium">{Number(m.chi_phi).toLocaleString('vi-VN')} đ</td>
                      <td className={`py-3 px-4 ${st.cls}`}>{st.label}</td>
                      <td className="py-3 px-4 text-right">
                        {(m.trang_thai_kt || 'CHO_QUYET_TOAN') !== 'DA_QUYET_TOAN' ? (
                          <button
                            onClick={() => settleMaint(m.ma_bao_duong, 'DA_QUYET_TOAN')}
                            className="h-8 px-3 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Duyệt chi</span>
                          </button>
                        ) : (
                          <span className="text-[12px] text-[#5E6B64]">Đã khóa sổ</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {maint.length > 0 && (
                <tfoot>
                  <tr className="bg-[#EBF1ED] text-[#1B2420] font-semibold border-t border-[#DCE3DF]">
                    <td colSpan={3} className="py-2.5 px-4">
                      Tổng chi phí bảo dưỡng · {maint.length} chứng từ
                    </td>
                    <td className="py-2.5 px-4 text-right">{totalMaintCost.toLocaleString('vi-VN')} đ</td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        )}

        {/* TAB 4: Thống kê chi phí theo xe */}
        {tab === 'by-vehicle' && (
          <div className="border border-[#E2E7E4] rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                  <th className="py-2.5 px-4">Biển kiểm soát · Loại xe</th>
                  <th className="py-2.5 px-4 text-right">Km đã đi (GPS)</th>
                  <th className="py-2.5 px-4 text-right">Tổng lít xăng</th>
                  <th className="py-2.5 px-4 text-right">Chi phí xăng</th>
                  <th className="py-2.5 px-4 text-right">Chi phí bảo dưỡng</th>
                  <th className="py-2.5 px-4 text-right">Tổng cộng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {costByVehicle.map((v) => (
                  <tr key={v.ma_xe} className="hover:bg-[#F9FBFA]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1F4E34]">{v.bien_kiem_soat}</div>
                      <div className="text-[12px] text-[#5E6B64]">{v.loai_xe}</div>
                    </td>
                    <td className="py-3 px-4 text-right font-medium">{v.actualKm.toLocaleString('vi-VN')} km</td>
                    <td className="py-3 px-4 text-right">{v.fLit.toFixed(1)} L</td>
                    <td className="py-3 px-4 text-right">{v.fCost.toLocaleString('vi-VN')} đ</td>
                    <td className="py-3 px-4 text-right">{v.mCost.toLocaleString('vi-VN')} đ</td>
                    <td className="py-3 px-4 text-right font-semibold">{v.total.toLocaleString('vi-VN')} đ</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[#EBF1ED] text-[#1B2420] font-semibold border-t border-[#DCE3DF]">
                  <td className="py-2.5 px-4">Toàn đội xe · {costByVehicle.length} phương tiện</td>
                  <td className="py-2.5 px-4 text-right">{budgetTotals.actualKm.toFixed(1)} km</td>
                  <td className="py-2.5 px-4 text-right">
                    {costByVehicle.reduce((s, v) => s + v.fLit, 0).toFixed(1)} L
                  </td>
                  <td className="py-2.5 px-4 text-right">{totalFuelCost.toLocaleString('vi-VN')} đ</td>
                  <td className="py-2.5 px-4 text-right">{totalMaintCost.toLocaleString('vi-VN')} đ</td>
                  <td className="py-2.5 px-4 text-right">
                    {(totalFuelCost + totalMaintCost).toLocaleString('vi-VN')} đ
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {previewInvoice && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-xl border border-[#DCE3DF] shadow-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#E2E7E4] flex items-center justify-between bg-[#F6F8F7]">
              <div>
                <div className="text-[14.5px] font-semibold text-[#1B2420]">
                  Chứng từ hóa đơn xăng dầu · {previewInvoice.bien_kiem_soat}
                </div>
                <div className="text-[12px] text-[#5E6B64]">
                  Ngày đổ: {previewInvoice.ngay_do}
                  {previewInvoice.nguoi_nop ? ` · Người nộp: ${previewInvoice.nguoi_nop}` : ''} ·{' '}
                  <strong>{previewInvoice.so_lit}L</strong> ·{' '}
                  <strong className="text-[#1F4E34]">
                    {Number(previewInvoice.thanh_tien).toLocaleString('vi-VN')} đ
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewInvoice(null)}
                className="w-8 h-8 rounded-lg hover:bg-[#E7ECE9] flex items-center justify-center text-[#5E6B64] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#FAF9F6] flex flex-col items-center max-h-[75vh] overflow-y-auto">
              <img
                src={previewInvoice.anh_hoa_don_data}
                alt={previewInvoice.anh_hoa_don_ten || 'Ảnh hóa đơn xăng dầu'}
                className="max-w-full max-h-[65vh] object-contain rounded border border-[#DCE3DF]"
              />
              {previewInvoice.anh_hoa_don_ten && (
                <div className="text-[11.5px] text-[#5E6B64] mt-2 font-mono">{previewInvoice.anh_hoa_don_ten}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
