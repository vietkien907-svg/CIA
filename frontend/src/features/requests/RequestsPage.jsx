import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Check, CornerUpLeft, Printer, FileDown, FileText, Eye, Search, Pencil, Trash2, Send } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { StatusText, ApprovalStepper } from '../../shared/StatusBadge';
import LocationAutocomplete, { GoogleMapPreview } from '../../shared/LocationAutocomplete';
import { buildOrderFormHtml, printVehicleOrderForm, downloadVehicleOrderWord } from '../../shared/printOrderForm';
import { MobileAccordionCard } from '../../shared/MobileAccordionCard';

const DEFAULT_ORIGIN = 'Học viện KT&CN An ninh (Bắc Ninh)';

function extractDestinationFromRoute(routeStr) {
  const s = String(routeStr || '').trim();
  if (!s) return '';
  const parts = s.split(/\s*(?:->|→)\s*/);
  return parts.length > 1 ? parts[parts.length - 1].trim() : s;
}

const EMPTY_FORM = {
  maDonVi: '',
  tenNguoiDeNghi: '',
  lanhDaoTiepNhan: '',
  soDienThoai: '0912.111.001',
  noiDungCongTac: '',
  diaDiemCongTac: '',
  soXe: 1,
  soCho: 7,
  soNguoi: 4,
  tgDiDuKien: '2026-12-27T08:00',
  tgVeDuKien: '2026-12-27T11:30',
  loTrinhDi: '',
  loTrinhVe: '',
};

export default function RequestsPage({ user, mode = 'requests', onApprovalsChanged }) {
  const [requests, setRequests] = useState([]);
  const [units, setUnits] = useState([]);
  const [selected, setSelected] = useState(null);
  const [checkedIds, setCheckedIds] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showFormPreview, setShowFormPreview] = useState(false);
  const [showSelectedPreview, setShowSelectedPreview] = useState(false);
  const [staffOpen, setStaffOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [yKien, setYKien] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // 3-column filter bar states
  const [unitFilter, setUnitFilter] = useState('ALL');
  const [seatFilter, setSeatFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);

  async function load() {
    const [data, unitList] = await Promise.all([
      apiFetch('/requests'),
      apiFetch('/units').catch(() => []),
    ]);
    const selectableUnits = (unitList || []).filter((u) => u.ma_ky_hieu !== 'BGD');
    setRequests(data);
    setUnits(selectableUnits);
    setForm((prev) => {
      const defUnitId =
        prev.maDonVi ||
        String(
          (user.unitId && selectableUnits.some((u) => u.ma_don_vi === user.unitId)
            ? user.unitId
            : selectableUnits[0]?.ma_don_vi) || ''
        );
      const uObj = selectableUnits.find((u) => String(u.ma_don_vi) === defUnitId);
      return {
        ...prev,
        maDonVi: defUnitId,
        tenNguoiDeNghi: prev.tenNguoiDeNghi || user.fullName || '',
        lanhDaoTiepNhan: prev.lanhDaoTiepNhan || uObj?.lanh_dao_label || '',
      };
    });
    setSelected((prev) => {
      if (prev) {
        const updated = data.find((x) => x.ma_phieu === prev.ma_phieu);
        return updated || (mode === 'approvals' ? null : data[0] || null);
      }
      return mode === 'approvals' ? null : data[0] || null;
    });
  }

  useEffect(() => {
    setCheckedIds([]);
    setRejectTarget(null);
    setMsg('');
    setErr('');
    load();
  }, [mode]);

  // Chỉ người lập phiếu (chế độ Đề nghị xe) mới được sửa/hủy; ở màn Ký duyệt không hiện nút Sửa/Hủy
  const canCreate = ['CAN_BO', 'LD_DON_VI', 'PHONG_7', 'LD_PHONG_7', 'KE_TOAN_P7', 'PHONG_8', 'LD_PHONG_8'].includes(user.role);
  const canEditOrCancel = (item) =>
    mode === 'requests' &&
    ['CAN_BO', 'LD_DON_VI', 'PHONG_7', 'LD_PHONG_7', 'KE_TOAN_P7', 'PHONG_8', 'LD_PHONG_8'].includes(user.role) &&
    ['NHAP', 'CHO_LD_DON_VI'].includes(item.trang_thai);

  const canApproveItem = (item) =>
    (['LD_DON_VI', 'LD_PHONG_8'].includes(user.role) && item.trang_thai === 'CHO_LD_DON_VI') ||
    (user.role === 'BAN_GIAM_DOC' && item.trang_thai === 'CHO_BAN_GIAM_DOC') ||
    (user.role === 'LD_PHONG_7' &&
      (item.trang_thai === 'CHO_LD_PHONG_7' ||
        (item.trang_thai === 'CHO_LD_DON_VI' && item.ma_don_vi === user.unitId)));

  const unitOptions = useMemo(
    () => Array.from(new Set(requests.map((r) => r.ten_don_vi).filter(Boolean))),
    [requests]
  );

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (mode === 'approvals') {
        if (['LD_DON_VI', 'LD_PHONG_8'].includes(user.role) && r.trang_thai !== 'CHO_LD_DON_VI') return false;
        if (user.role === 'BAN_GIAM_DOC' && r.trang_thai !== 'CHO_BAN_GIAM_DOC') return false;
        if (
          user.role === 'LD_PHONG_7' &&
          !(r.trang_thai === 'CHO_LD_PHONG_7' || (r.trang_thai === 'CHO_LD_DON_VI' && r.ma_don_vi === user.unitId))
        ) {
          return false;
        }
      } else if (statusFilter !== 'ALL' && r.trang_thai !== statusFilter) {
        return false;
      }
      if (unitFilter !== 'ALL' && r.ten_don_vi !== unitFilter) return false;
      if (seatFilter !== 'ALL' && String(r.so_cho) !== seatFilter) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = `${r.so_phieu} ${r.ten_don_vi} ${r.noi_dung_cong_tac} ${r.nguoi_de_nghi || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [requests, mode, user.role, unitFilter, seatFilter, statusFilter, searchTerm]);

  const approvableIds = useMemo(
    () => filtered.filter((r) => canApproveItem(r)).map((r) => r.ma_phieu),
    [filtered, user.role]
  );
  const allChecked = approvableIds.length > 0 && approvableIds.every((id) => checkedIds.includes(id));

  function toggleAll() {
    if (allChecked) setCheckedIds([]);
    else setCheckedIds(approvableIds);
  }

  function toggleOne(id) {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function handleDestinationChange(val) {
    const dest = String(val || '');
    const trimmed = dest.trim();
    setForm((prev) => ({
      ...prev,
      diaDiemCongTac: dest,
      loTrinhDi: trimmed ? `${DEFAULT_ORIGIN} → ${trimmed}` : '',
      loTrinhVe: trimmed ? `${trimmed} → ${DEFAULT_ORIGIN}` : '',
    }));
  }

  function openEditForm(item) {
    setEditingId(item.ma_phieu);
    setForm({
      maDonVi: String(item.ma_don_vi || user.unitId || ''),
      tenNguoiDeNghi: item.nguoi_de_nghi || user.fullName || '',
      lanhDaoTiepNhan: item.lanh_dao_tiep_nhan || '',
      soDienThoai: item.so_dien_thoai_lien_he || '',
      noiDungCongTac: item.noi_dung_cong_tac || '',
      diaDiemCongTac: extractDestinationFromRoute(item.lo_trinh_di),
      soXe: item.so_xe || 1,
      soCho: item.so_cho || 7,
      soNguoi: item.so_nguoi || 4,
      tgDiDuKien: String(item.tg_di_du_kien || '').replace(' ', 'T').slice(0, 16),
      tgVeDuKien: String(item.tg_ve_du_kien || '').replace(' ', 'T').slice(0, 16),
      loTrinhDi: item.lo_trinh_di || '',
      loTrinhVe: item.lo_trinh_ve || '',
    });
    setShowCreate(true);
    setErr('');
    setMsg('');
  }

  const livePreviewRequest = useMemo(() => {
    const unitObj = units.find((u) => String(u.ma_don_vi) === String(form.maDonVi));
    return {
      so_phieu: editingId ? `PDX-${editingId}` : 'DỰ THẢO',
      ten_don_vi: unitObj?.ten_don_vi || user?.unitName || '',
      nguoi_de_nghi: form.tenNguoiDeNghi || user?.fullName || '',
      lanh_dao_tiep_nhan: form.lanhDaoTiepNhan || '',
      so_dien_thoai_lien_he: form.soDienThoai || '',
      noi_dung_cong_tac: form.noiDungCongTac || '',
      so_xe: form.soXe || 1,
      so_cho: form.soCho || 7,
      so_nguoi: form.soNguoi || 1,
      tg_di_du_kien: form.tgDiDuKien ? form.tgDiDuKien.replace('T', ' ') : '',
      tg_ve_du_kien: form.tgVeDuKien ? form.tgVeDuKien.replace('T', ' ') : '',
      lo_trinh_di: form.loTrinhDi || '',
      lo_trinh_ve: form.loTrinhVe || '',
    };
  }, [form, units, user, editingId]);

  async function saveRequest(isDraft) {
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      if (editingId) {
        await apiFetch(`/requests/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        setMsg('Đã cập nhật nội dung phiếu đề nghị.');
      } else {
        const res = await apiFetch('/requests', {
          method: 'POST',
          body: JSON.stringify({ ...form, isDraft }),
        });
        setMsg(
          isDraft
            ? `Đã lưu bản nháp ${res.so_phieu}. Bạn có thể chỉnh sửa hoặc gửi trình ký sau.`
            : `Đã lập phiếu ${res.so_phieu} và chuyển tới ${res.lanh_dao_tiep_nhan || 'Lãnh đạo đơn vị'} xác nhận.`
        );
      }
      setShowCreate(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await load();
      onApprovalsChanged?.();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmitDraft(maPhieu) {
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      await apiFetch(`/requests/${maPhieu}/submit`, { method: 'POST' });
      setMsg('Đã gửi phiếu từ bản nháp sang chờ Lãnh đạo đơn vị xác nhận.');
      await load();
      onApprovalsChanged?.();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelRequest(maPhieu) {
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      await apiFetch(`/requests/${maPhieu}/cancel`, { method: 'POST' });
      setMsg('Đã hủy phiếu đề nghị sử dụng xe.');
      await load();
      onApprovalsChanged?.();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleApprove(maPhieu, decision, customNote) {
    setErr('');
    setMsg('');
    setBusy(true);
    try {
      await apiFetch(`/requests/${maPhieu}/approve`, {
        method: 'POST',
        body: JSON.stringify({ decision, yKien: customNote !== undefined ? customNote : yKien }),
      });
      setMsg(decision === 'DONG_Y' ? 'Đã ký duyệt và chuyển sang bước tiếp theo.' : 'Đã trả lại phiếu đề nghị.');
      setYKien('');
      setRejectTarget(null);
      setRejectReason('');
      setCheckedIds((prev) => prev.filter((id) => id !== maPhieu));
      await load();
      onApprovalsChanged?.();
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleBatchApprove() {
    if (checkedIds.length === 0) return;
    setErr('');
    setMsg('');
    setBusy(true);
    let okCount = 0;
    const errors = [];
    for (const id of checkedIds) {
      try {
        await apiFetch(`/requests/${id}/approve`, {
          method: 'POST',
          body: JSON.stringify({ decision: 'DONG_Y', yKien: 'Ký duyệt theo lô' }),
        });
        okCount += 1;
      } catch (e2) {
        errors.push(`#${id}: ${e2.message}`);
      }
    }
    setCheckedIds([]);
    await load();
    onApprovalsChanged?.();
    if (okCount > 0) setMsg(`Đã ký duyệt thành công ${okCount} phiếu đề nghị.`);
    if (errors.length > 0) setErr(errors.join('; '));
    setBusy(false);
  }

  return (
    <div className="flex flex-col h-full">
      {/* Top Bar */}
      <div className="h-14 px-6 border-b border-[#E2E7E4] flex items-center justify-between bg-white shrink-0">
        <h2 className="text-[19px] font-semibold text-[#1B2420]">
          {mode === 'approvals' ? 'Ký duyệt' : 'Đề nghị sử dụng xe (Phần I)'}
        </h2>
        <div className="flex items-center gap-2">
          {mode === 'approvals' && (
            <button
              onClick={handleBatchApprove}
              disabled={checkedIds.length === 0 || busy}
              className="h-9 px-4 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Ký duyệt đã chọn ({checkedIds.length})</span>
            </button>
          )}
          {canCreate && mode !== 'approvals' && (
            <button
              onClick={() => {
                const defUnitId = String(user.unitId || units[0]?.ma_don_vi || '');
                const uObj = units.find((u) => String(u.ma_don_vi) === defUnitId);
                const freshForm = {
                  ...EMPTY_FORM,
                  maDonVi: defUnitId,
                  tenNguoiDeNghi: user.fullName || '',
                  lanhDaoTiepNhan: uObj?.lanh_dao_label || '',
                };
                if (showCreate) {
                  setShowCreate(false);
                  setEditingId(null);
                  setForm(freshForm);
                } else {
                  setEditingId(null);
                  setForm(freshForm);
                  setShowCreate(true);
                }
              }}
              className="h-9 px-3.5 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showCreate ? 'Đóng biểu mẫu' : 'Tạo đề nghị xe'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-6 space-y-5 overflow-y-auto">
        {/* 3-Column Context Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-[12px] text-[#5E6B64] mb-1">Đơn vị</label>
            {['LD_DON_VI', 'LD_PHONG_8'].includes(user.role) && mode === 'approvals' ? (
              <div className="w-full h-9 px-3 rounded-lg border border-[#DCE3DF] bg-[#F7F9F8] text-[13px] text-[#1F4E34] font-medium flex items-center truncate">
                {user.unitName || 'Đơn vị phụ trách'}
              </div>
            ) : (
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#275D3E]"
              >
                <option value="ALL">Tất cả các đơn vị</option>
                {unitOptions.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div>
            <label className="block text-[12px] text-[#5E6B64] mb-1">Loại xe yêu cầu</label>
            <select
              value={seatFilter}
              onChange={(e) => setSeatFilter(e.target.value)}
              className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#275D3E]"
            >
              <option value="ALL">Tất cả các loại xe</option>
              <option value="4">Xe 4 chỗ</option>
              <option value="7">Xe 7 chỗ</option>
              <option value="9">Xe 9 chỗ</option>
              <option value="16">Xe 16 chỗ</option>
              <option value="29">Xe 29 chỗ</option>
              <option value="45">Xe 45 chỗ</option>
              <option value="6">Xe thùng đặc chủng</option>
              <option value="5">Xe cứu thương</option>
            </select>
          </div>
          {mode === 'approvals' ? (
            <div>
              <label className="block text-[12px] text-[#5E6B64] mb-1">Tìm kiếm nhanh</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#76827B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Số phiếu, đơn vị, nội dung..."
                  className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] focus:outline-none focus:border-[#275D3E]"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-[12px] text-[#5E6B64] mb-1">Trạng thái</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] text-[#1B2420] focus:outline-none focus:border-[#275D3E]"
              >
                <option value="ALL">Tất cả trạng thái</option>
                <option value="NHAP">Bản nháp</option>
                <option value="CHO_LD_DON_VI">Chờ LĐ đơn vị</option>
                <option value="CHO_BAN_GIAM_DOC">Chờ Ban Giám đốc</option>
                <option value="DA_DUYET_CHO_XEP">Đã duyệt · Chờ CB P7 xếp xe</option>
                <option value="CHO_LD_PHONG_7">Chờ LĐ Phòng 7 ký ban hành</option>
                <option value="DA_BAN_HANH">Đã ban hành Lệnh</option>
                <option value="DANG_THUC_HIEN">Đang thực hiện</option>
                <option value="HOAN_THANH">Hoàn tất</option>
                <option value="DA_HUY">Đã hủy</option>
                <option value="BI_TU_CHOI">Trả lại / Từ chối</option>
              </select>
            </div>
          )}
        </div>

        {msg && (
          <div className="bg-[#F4F8F5] border border-[#B7D3C2] text-[#1F4E34] px-4 py-2.5 rounded-lg text-[13px]">
            {msg}
          </div>
        )}
        {err && (
          <div className="bg-[#FDF5F4] border border-[#E5B8B1] text-[#B84A39] px-4 py-2.5 rounded-lg text-[13px]">
            {err}
          </div>
        )}

        {/* Inline Creation / Edit Form (UC01: Lưu nháp hoặc Gửi đề nghị) */}
        {showCreate && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveRequest(false);
            }}
            className="bg-white border border-[#DCE3DF] rounded-lg p-5 space-y-4"
          >
            <div className="text-[14px] font-semibold text-[#1F4E34] flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              <span>
                {editingId
                  ? 'Chỉnh sửa biểu mẫu Phần I — Đề nghị sử dụng xe ô tô'
                  : 'Biểu mẫu Phần I — Đề nghị sử dụng xe ô tô'}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Đơn vị công tác (Phòng / Khoa / Trung tâm / Tổ chức) *</label>
                <select
                  required
                  value={form.maDonVi}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    const uObj = units.find((u) => String(u.ma_don_vi) === nextId);
                    const firstStaff = uObj?.staff?.[0];
                    setForm({
                      ...form,
                      maDonVi: nextId,
                      lanhDaoTiepNhan: uObj?.lanh_dao_label || '',
                      tenNguoiDeNghi: firstStaff ? firstStaff.ho_ten : form.tenNguoiDeNghi,
                      soDienThoai: firstStaff?.so_dien_thoai || form.soDienThoai,
                    });
                  }}
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px] bg-white"
                >
                  {Array.from(new Set(units.map((u) => u.nhom || 'Đơn vị khác'))).map((group) => (
                    <optgroup key={group} label={group}>
                      {units
                        .filter((u) => (u.nhom || 'Đơn vị khác') === group)
                        .map((u) => (
                          <option key={u.ma_don_vi} value={u.ma_don_vi}>
                            {u.ten_don_vi}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Cấp xác nhận đơn vị (Trưởng hoặc Phó đều ký được)</label>
                <div className="w-full h-9 px-3 rounded-md border border-[#DCE3DF] bg-[#F7F9F8] text-[13px] text-[#1F4E34] font-medium flex items-center truncate">
                  {units.find((u) => String(u.ma_don_vi) === String(form.maDonVi))?.lanh_dao_label || 'Trưởng / Phó đơn vị'}
                </div>
              </div>
              <div className="relative">
                <label className="block text-[12px] text-[#5E6B64] mb-1">
                  Họ tên cán bộ / giảng viên đề nghị (bấm chọn từ danh sách đơn vị) *
                </label>
                <input
                  required
                  value={form.tenNguoiDeNghi}
                  onFocus={() => setStaffOpen(true)}
                  onBlur={() => setTimeout(() => setStaffOpen(false), 160)}
                  onChange={(e) => {
                    setForm({ ...form, tenNguoiDeNghi: e.target.value });
                    setStaffOpen(true);
                  }}
                  placeholder="Bấm để chọn tên cán bộ/giảng viên trong đơn vị..."
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px] focus:outline-none focus:border-[#275D3E]"
                />
                {staffOpen && (() => {
                  const uObj = units.find((u) => String(u.ma_don_vi) === String(form.maDonVi));
                  const list = uObj?.staff || [];
                  const q = (form.tenNguoiDeNghi || '').trim().toLowerCase();
                  const matches = list.filter((s) => !q || s.ho_ten.toLowerCase().includes(q) || s.chuc_vu.toLowerCase().includes(q));
                  const displayList = matches.length > 0 ? matches : list;
                  if (displayList.length === 0) return null;
                  return (
                    <div className="absolute z-40 mt-1 w-full bg-white border border-[#DCE3DF] rounded-lg shadow-sm max-h-52 overflow-y-auto divide-y divide-[#EDF1EE]">
                      {displayList.map((s) => (
                        <button
                          key={s.ho_ten}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setForm({
                              ...form,
                              tenNguoiDeNghi: s.ho_ten,
                              soDienThoai: s.so_dien_thoai || form.soDienThoai,
                            });
                            setStaffOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 text-[12.5px] flex items-center justify-between gap-2 cursor-pointer ${
                            form.tenNguoiDeNghi === s.ho_ten ? 'bg-[#E3EDE7] text-[#1F4E34] font-semibold' : 'hover:bg-[#F4F8F5] text-[#1B2420]'
                          }`}
                        >
                          <span>{s.ho_ten}</span>
                          <span className="text-[11.5px] text-[#5E6B64] shrink-0">{s.chuc_vu}</span>
                        </button>
                      ))}
                    </div>
                  );
                })()}
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Số điện thoại liên hệ</label>
                <input
                  value={form.soDienThoai}
                  onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px]"
                />
              </div>
              <div className="md:col-span-2 bg-[#F4F8F5] border border-[#DCE3DF] rounded-md px-3.5 py-2 text-[12.5px] text-[#1F4E34]">
                <strong>Luồng chuyển tiếp tự động:</strong> {form.tenNguoiDeNghi || user.fullName} →{' '}
                <strong>{units.find((u) => String(u.ma_don_vi) === String(form.maDonVi))?.lanh_dao_label || 'Trưởng / Phó đơn vị'}</strong>{' '}
                (Trưởng hoặc Phó ký đều được) → Ban Giám đốc ký duyệt → Cán bộ Phòng 7 xếp xe → Lãnh đạo Phòng 7 ký ban hành Lệnh
              </div>
              <div className="md:col-span-2">
                <label className="block text-[12px] text-[#5E6B64] mb-1">Nội dung công tác *</label>
                <input
                  required
                  value={form.noiDungCongTac}
                  onChange={(e) => setForm({ ...form, noiDungCongTac: e.target.value })}
                  placeholder="Ví dụ: Họp giao ban tại Cục CNTT - Bộ Công an"
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px]"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Số xe</label>
                  <input
                    type="number"
                    min="1"
                    value={form.soXe}
                    onChange={(e) => setForm({ ...form, soXe: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Số chỗ</label>
                  <select
                    value={form.soCho}
                    onChange={(e) => setForm({ ...form, soCho: e.target.value })}
                    className="w-full h-9 px-2 rounded-md border border-[#D5DDD9] text-[13px] bg-white"
                  >
                    <option value="4">Xe 4 chỗ</option>
                    <option value="7">Xe 7 chỗ</option>
                    <option value="9">Xe 9 chỗ</option>
                    <option value="16">Xe 16 chỗ</option>
                    <option value="29">Xe 29 chỗ</option>
                    <option value="45">Xe 45 chỗ</option>
                    <option value="6">Xe thùng đặc chủng</option>
                    <option value="5">Xe cứu thương</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] text-[#5E6B64] mb-1">Số người</label>
                  <input
                    type="number"
                    min="1"
                    value={form.soNguoi}
                    onChange={(e) => setForm({ ...form, soNguoi: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-md border border-[#D5DDD9] text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Giờ, ngày đi dự kiến *</label>
                <input
                  type="datetime-local"
                  required
                  value={form.tgDiDuKien}
                  onChange={(e) => setForm({ ...form, tgDiDuKien: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Giờ, ngày về dự kiến *</label>
                <input
                  type="datetime-local"
                  required
                  value={form.tgVeDuKien}
                  onChange={(e) => setForm({ ...form, tgVeDuKien: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] text-[13px]"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[12px] font-medium text-[#1F4E34] mb-1">
                  Địa điểm nơi công tác (Nơi đến) * — tự động cập nhật Lộ trình đi &amp; Lộ trình về
                </label>
                <LocationAutocomplete
                  required
                  value={form.diaDiemCongTac}
                  onChange={handleDestinationChange}
                  placeholder="Nhập cơ quan, địa chỉ công tác (vd: 47 Phạm Văn Đồng, Hà Nội)..."
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Lộ trình đưa đi (tự cập nhật) *</label>
                <input
                  required
                  value={form.loTrinhDi}
                  onChange={(e) => setForm({ ...form, loTrinhDi: e.target.value })}
                  placeholder="Học viện KT&CN An ninh (Bắc Ninh) → Nơi công tác"
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] bg-[#F8FAF9] text-[#1B2420] text-[13px] focus:outline-none focus:bg-white focus:border-[#275D3E]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Lộ trình đưa về (tự cập nhật) *</label>
                <input
                  required
                  value={form.loTrinhVe}
                  onChange={(e) => setForm({ ...form, loTrinhVe: e.target.value })}
                  placeholder="Nơi công tác → Học viện KT&CN An ninh (Bắc Ninh)"
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9] bg-[#F8FAF9] text-[#1B2420] text-[13px] focus:outline-none focus:bg-white focus:border-[#275D3E]"
                />
              </div>
              <div className="md:col-span-2">
                <GoogleMapPreview destination={form.diaDiemCongTac || form.loTrinhDi} />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowFormPreview((v) => !v)}
                className={`h-9 px-3.5 rounded-md border text-[13px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showFormPreview
                    ? 'bg-[#EEF5F1] border-[#275D3E] text-[#1F4E34]'
                    : 'bg-white border-[#D5DDD9] text-[#1B2420] hover:bg-[#F7F9F8]'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span>{showFormPreview ? 'Ẩn xem trước biểu mẫu' : 'Xem trước biểu mẫu'}</span>
              </button>
              <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setShowFormPreview(false);
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
                className="h-9 px-4 rounded-md border border-[#D5DDD9] text-[13px] cursor-pointer"
              >
                Hủy
              </button>
              {!editingId && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => saveRequest(true)}
                  className="h-9 px-4 rounded-md border border-[#275D3E] text-[#1F4E34] hover:bg-[#F4F8F5] text-[13px] font-medium cursor-pointer"
                >
                  Lưu nháp
                </button>
              )}
              <button
                type="submit"
                disabled={busy}
                className="h-9 px-4 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium cursor-pointer"
              >
                {editingId ? 'Lưu chỉnh sửa' : 'Gửi đề nghị trình ký'}
              </button>
              </div>
            </div>

            {/* Khung xem trước trực tiếp Biểu mẫu Đề nghị / Lệnh điều xe trước khi gửi */}
            {showFormPreview && (
              <div className="mt-3 border border-[#CFE0D6] rounded-xl overflow-hidden bg-[#F4F8F5]">
                <div className="px-4 py-2.5 bg-[#EEF5F1] border-b border-[#D4E6DC] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] font-semibold text-[#1D4E35]">
                    Xem trước Biểu mẫu Đề nghị &amp; Lệnh điều xe (tự động điền theo dữ liệu đang nhập)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => printVehicleOrderForm(livePreviewRequest, null)}
                      className="h-8 px-2.5 rounded-lg border border-[#D4DCD7] bg-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>In / PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadVehicleOrderWord(livePreviewRequest, null)}
                      className="h-8 px-2.5 rounded-lg bg-[#275D3E] text-white text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Tải Word</span>
                    </button>
                  </div>
                </div>
                <div className="p-3 bg-[#F3F6F4]">
                  <iframe
                    title="Xem trước biểu mẫu đề nghị xe"
                    srcDoc={buildOrderFormHtml(livePreviewRequest, null)}
                    className="w-full h-[580px] sm:h-[720px] border border-[#D4DCD7] rounded-lg bg-white"
                  />
                </div>
              </div>
            )}
          </form>
        )}

        {/* Inline Reject Reason Bar */}
        {rejectTarget && (
          <div className="bg-[#FDF5F4] border border-[#E5B8B1] rounded-lg p-4 flex flex-wrap items-center gap-3">
            <div className="text-[13px] text-[#B84A39] font-medium shrink-0">
              Trả lại phiếu <strong>{rejectTarget.so_phieu}</strong>:
            </div>
            <input
              autoFocus
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Nhập lý do trả lại (bắt buộc)..."
              className="flex-1 min-w-[220px] h-9 px-3 rounded-md border border-[#E5B8B1] bg-white text-[13px] focus:outline-none"
            />
            <button
              onClick={() => {
                setRejectTarget(null);
                setRejectReason('');
              }}
              className="h-9 px-3 rounded-md border border-[#D5DDD9] bg-white text-[13px] cursor-pointer"
            >
              Hủy
            </button>
            <button
              disabled={busy || !rejectReason.trim()}
              onClick={() => handleApprove(rejectTarget.ma_phieu, 'TU_CHOI', rejectReason)}
              className="h-9 px-3.5 rounded-md bg-[#B84A39] hover:bg-[#9C3B2C] disabled:opacity-50 text-white text-[13px] font-medium cursor-pointer"
            >
              Xác nhận trả lại
            </button>
          </div>
        )}

        {/* Requests / Approvals List Table */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <div className="text-[13.5px] font-semibold text-[#1B2420]">
              {mode === 'approvals' ? `Văn bản chờ ký · ${filtered.length}` : `Danh sách phiếu đề nghị · ${filtered.length}`}
            </div>
            {mode === 'requests' && (
              <div className="relative w-60">
                <Search className="w-3.5 h-3.5 text-[#76827B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm số phiếu, nội dung..."
                  className="w-full h-8 pl-8 pr-3 rounded-md border border-[#D5DDD9] bg-white text-[12.5px] focus:outline-none focus:border-[#275D3E]"
                />
              </div>
            )}
          </div>

          <div className="md:hidden space-y-2.5">
            {filtered.length === 0 ? (
              <div className="bg-white border border-[#DCE5DF] rounded-2xl p-6 text-center text-[13px] text-[#76827B]">
                {mode === 'approvals'
                  ? 'Hiện không có văn bản nào đang chờ ký duyệt.'
                  : 'Không có phiếu nào trong danh sách này.'}
              </div>
            ) : (
              filtered.map((r, idx) => (
                <MobileAccordionCard
                  key={r.ma_phieu}
                  defaultOpen={idx === 0}
                  title={r.so_phieu}
                  badge={<StatusText status={r.trang_thai} />}
                  subtitle={r.noi_dung_cong_tac}
                  fields={[
                    { label: 'Đơn vị đề nghị', value: r.ten_don_vi },
                    { label: 'Người trình', value: r.nguoi_de_nghi },
                    { label: 'Yêu cầu phương tiện', value: `${r.so_xe} xe · ${r.so_cho} chỗ`, highlight: true },
                    { label: 'Thời gian đi dự kiến', value: r.tg_di_du_kien },
                    { label: 'Nội dung công tác', value: r.noi_dung_cong_tac, span2: true },
                  ]}
                  actions={
                    <>
                      <button
                        onClick={() => setSelected(r)}
                        className="h-9 px-3 rounded-xl border border-[#D5DDD9] bg-white text-[#1B2420] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Xem chi tiết</span>
                      </button>
                      {mode === 'approvals' && (
                        <>
                          <button
                            disabled={busy}
                            onClick={() => {
                              setRejectTarget(r);
                              setRejectReason('');
                            }}
                            className="h-9 px-3 rounded-xl border border-[#E5B8B1] bg-[#FDF5F4] text-[#B84A39] text-[12.5px] font-medium cursor-pointer"
                          >
                            Trả lại
                          </button>
                          <button
                            disabled={busy}
                            onClick={() => handleApprove(r.ma_phieu, 'DONG_Y', '')}
                            className="h-9 px-3.5 rounded-xl bg-[#275D3E] text-white text-[12.5px] font-semibold cursor-pointer"
                          >
                            Ký duyệt
                          </button>
                        </>
                      )}
                    </>
                  }
                />
              ))
            )}
          </div>

          <div className="hidden md:block border border-[#E2E7E4] rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EBF1ED] text-[#2C3E35] font-semibold">
                  {mode === 'approvals' && (
                    <th className="py-2.5 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allChecked}
                        onChange={toggleAll}
                        disabled={approvableIds.length === 0}
                        className="w-4 h-4 accent-[#275D3E] cursor-pointer align-middle"
                        aria-label="Chọn tất cả"
                      />
                    </th>
                  )}
                  <th className="py-2.5 px-4">Văn bản · Nội dung</th>
                  <th className="py-2.5 px-4">Đơn vị · Người trình</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Yêu cầu</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Thời gian đi</th>
                  {mode === 'approvals' ? (
                    <th className="py-2.5 px-4 text-right">Thao tác</th>
                  ) : (
                    <th className="py-2.5 px-4">Trạng thái</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-7 text-center text-[#76827B]">
                      {mode === 'approvals'
                        ? 'Hiện không có văn bản nào đang chờ ký duyệt.'
                        : 'Không có phiếu nào trong danh sách này.'}
                    </td>
                  </tr>
                ) : (
                  filtered.map((r) => {
                    const isChecked = checkedIds.includes(r.ma_phieu);
                    const isSelected = selected?.ma_phieu === r.ma_phieu;
                    return (
                      <tr
                        key={r.ma_phieu}
                        onClick={() => setSelected(r)}
                        className={`cursor-pointer ${
                          isSelected ? 'bg-[#F0F6F2]' : 'hover:bg-[#F9FBFA]'
                        }`}
                      >
                        {mode === 'approvals' && (
                          <td className="py-3 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleOne(r.ma_phieu)}
                              className="w-4 h-4 accent-[#275D3E] cursor-pointer align-middle"
                            />
                          </td>
                        )}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#1F4E34]">{r.so_phieu}</div>
                          <div className="text-[12.5px] text-[#1B2420] line-clamp-1">{r.noi_dung_cong_tac}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div>{r.ten_don_vi}</div>
                          <div className="text-[12px] text-[#5E6B64]">{r.nguoi_de_nghi}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {r.so_xe} xe · {r.so_cho} chỗ
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap text-[#5E6B64]">{r.tg_di_du_kien}</td>
                        {mode === 'approvals' ? (
                          <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                onClick={() => setSelected(r)}
                                title="Xem chi tiết"
                                className="h-8 w-8 rounded-md border border-[#D5DDD9] bg-white hover:bg-[#F7F9F8] text-[#2C3E35] inline-flex items-center justify-center cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                disabled={busy}
                                onClick={() => {
                                  setRejectTarget(r);
                                  setRejectReason('');
                                }}
                                className="h-8 px-2.5 rounded-md border border-[#D5DDD9] bg-white hover:bg-[#FDF5F4] hover:border-[#E5B8B1] hover:text-[#B84A39] text-[#2C3E35] text-[12.5px] cursor-pointer"
                              >
                                Trả lại
                              </button>
                              <button
                                disabled={busy}
                                onClick={() => handleApprove(r.ma_phieu, 'DONG_Y', '')}
                                className="h-8 px-3 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] disabled:opacity-50 text-white text-[12.5px] font-medium cursor-pointer"
                              >
                                Ký duyệt
                              </button>
                            </div>
                          </td>
                        ) : (
                          <td className="py-3 px-4">
                            <StatusText status={r.trang_thai} />
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Request Stepper + Detail */}
        {selected && (
          <div className="bg-white border border-[#DCE3DF] rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[15px] font-semibold text-[#1B2420]">{selected.so_phieu}</span>
                <span className="mx-2 text-[#8A9690]">·</span>
                <span className="text-[13px] text-[#5E6B64]">{selected.ten_don_vi}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusText status={selected.trang_thai} note={selected.ly_do_tu_choi} />
                {canEditOrCancel(selected) && (
                  <>
                    {selected.trang_thai === 'NHAP' && (
                      <button
                        disabled={busy}
                        onClick={() => handleSubmitDraft(selected.ma_phieu)}
                        className="h-8 px-3 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[12px] font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Gửi trình ký</span>
                      </button>
                    )}
                    <button
                      disabled={busy}
                      onClick={() => openEditForm(selected)}
                      className="h-8 px-2.5 rounded-md border border-[#D5DDD9] hover:bg-[#F7F9F8] text-[12px] flex items-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Sửa</span>
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleCancelRequest(selected.ma_phieu)}
                      className="h-8 px-2.5 rounded-md border border-[#E5B8B1] text-[#B84A39] hover:bg-[#FDF5F4] text-[12px] flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hủy phiếu</span>
                    </button>
                  </>
                )}
                <button
                  onClick={() => setShowSelectedPreview((v) => !v)}
                  className={`h-8 px-3 rounded-md border text-[12px] flex items-center gap-1.5 cursor-pointer ${
                    showSelectedPreview
                      ? 'bg-[#EEF5F1] border-[#275D3E] text-[#1F4E34] font-semibold'
                      : 'border-[#D5DDD9] bg-white hover:bg-[#F7F9F8] text-[#1B2420]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showSelectedPreview ? 'Ẩn biểu mẫu' : 'Xem trước biểu mẫu'}</span>
                </button>
                <button
                  onClick={() => printVehicleOrderForm(selected, selected.orders?.[0] || null)}
                  className="h-8 px-3 rounded-md border border-[#D5DDD9] hover:bg-[#F7F9F8] text-[12px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In theo mẫu ban hành</span>
                </button>
                <button
                  onClick={() => downloadVehicleOrderWord(selected, selected.orders?.[0] || null)}
                  className="h-8 px-3 rounded-md border border-[#275D3E] text-[#1F4E34] hover:bg-[#F4F8F5] text-[12px] flex items-center gap-1.5 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>Tải Word (.doc)</span>
                </button>
              </div>
            </div>

            {showSelectedPreview && (
              <div className="border border-[#CFE0D6] rounded-xl overflow-hidden bg-[#F3F6F4] p-3">
                <iframe
                  title={`Xem trước biểu mẫu ${selected.so_phieu}`}
                  srcDoc={buildOrderFormHtml(selected, selected.orders?.[0] || null)}
                  className="w-full h-[580px] sm:h-[720px] border border-[#D4DCD7] rounded-lg bg-white"
                />
              </div>
            )}

            <ApprovalStepper status={selected.trang_thai} approvals={selected.approvals} />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
              <div className="bg-[#F7F9F8] border border-[#E2E7E4] rounded-lg p-4 text-[13px] space-y-1.5">
                <div className="font-semibold text-[#1B2420] mb-2">Nội dung đề nghị</div>
                <div><span className="text-[#5E6B64]">Người đề nghị:</span> {selected.nguoi_de_nghi} · {selected.ten_don_vi}</div>
                <div><span className="text-[#5E6B64]">Cấp xác nhận đơn vị:</span> <strong className="text-[#1F4E34]">{selected.lanh_dao_tiep_nhan}</strong></div>
                <div><span className="text-[#5E6B64]">Công tác:</span> {selected.noi_dung_cong_tac}</div>
                <div><span className="text-[#5E6B64]">Yêu cầu:</span> {selected.so_xe} xe · {selected.so_cho} chỗ · {selected.so_nguoi} người</div>
                <div><span className="text-[#5E6B64]">Thời gian:</span> {selected.tg_di_du_kien} → {selected.tg_ve_du_kien}</div>
                <div><span className="text-[#5E6B64]">Lộ trình đi:</span> {selected.lo_trinh_di}</div>
                <div><span className="text-[#5E6B64]">Lộ trình về:</span> {selected.lo_trinh_ve}</div>
                {selected.orders?.length > 0 && (
                  <div className="pt-2 mt-2 border-t border-[#DCE3DF] text-[#1F4E34]">
                    <strong>Lệnh đã ban hành:</strong>{' '}
                    {selected.orders.map((o) => `${o.so_lenh} (${o.bien_kiem_soat} · ${o.ten_lai_xe})`).join('; ')}
                  </div>
                )}
              </div>

              {canApproveItem(selected) ? (
                <div className="bg-white border border-[#DCE3DF] rounded-lg p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-semibold text-[#1B2420] mb-1.5">
                      Ý kiến phê duyệt ({user.roleName})
                    </div>
                    <textarea
                      rows={3}
                      value={yKien}
                      onChange={(e) => setYKien(e.target.value)}
                      placeholder="Nhập ý kiến ghi chú (bắt buộc nhập lý do nếu từ chối)..."
                      className="w-full p-2.5 rounded-md border border-[#D5DDD9] text-[13px] focus:outline-none focus:border-[#275D3E]"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      disabled={busy}
                      onClick={() => handleApprove(selected.ma_phieu, 'TU_CHOI')}
                      className="h-9 px-3.5 rounded-md border border-[#E5B8B1] text-[#B84A39] hover:bg-[#FDF5F4] text-[13px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <CornerUpLeft className="w-4 h-4" />
                      <span>Trả lại / Từ chối</span>
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleApprove(selected.ma_phieu, 'DONG_Y')}
                      className="h-9 px-4 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>
                        {['LD_DON_VI', 'LD_PHONG_8'].includes(user.role)
                          ? 'Xác nhận & Trình Ban GĐ'
                          : user.role === 'BAN_GIAM_DOC'
                          ? 'Ký duyệt & Chuyển CB Phòng 7'
                          : 'Ký duyệt & Ban hành Lệnh'}
                      </span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-[#F7F9F8] border border-[#E2E7E4] rounded-lg p-4 text-[13px]">
                  <div className="font-semibold text-[#1B2420] mb-2">Lịch sử xử lý</div>
                  {selected.approvals?.length ? (
                    <ul className="space-y-1.5">
                      {selected.approvals.map((a) => (
                        <li key={a.ma_phe_duyet} className="text-[#5E6B64]">
                          <strong className="text-[#1B2420]">{a.nguoi_duyet}</strong> ({a.cap_duyet}) ·{' '}
                          <span>{a.ket_qua}</span> — {a.y_kien || 'Không ghi chú'}{' '}
                          <span className="text-[11px]">[{a.thoi_gian}]</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="text-[#76827B]">Chưa có lượt ký duyệt nào.</div>
                  )}
                </div>
              )}
            </div>

            <GoogleMapPreview destination={selected.lo_trinh_di} />
          </div>
        )}
      </div>
    </div>
  );
}
