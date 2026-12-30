import React, { useEffect, useState } from 'react';
import { Plus, ShieldCheck, Check, Lock, Unlock, Cpu, Search, Image as ImageIcon, Trash2 } from 'lucide-react';
import { apiFetch } from '../../shared/api';
import { MobileAccordionCard } from '../../shared/MobileAccordionCard';
import {
  loadCampusBgConfig,
  saveCampusBgConfig,
  getAllCampusBackgrounds,
} from '../../shared/campusBackground';

const RULES_STORAGE_KEY = 'fleet_regulations_v2';

const DEFAULT_RULES = {
  fuelAlertPct: 15,
  inspectionWarnDays: 30,
  maxSpeedKmh: 80,
  gpsIntervalSec: 5,
  norms: [
    { id: '4', label: 'Xe 4 chỗ', fuelType: 'Xăng RON 95', literPer100Km: 8.5 },
    { id: '7', label: 'Xe 7 chỗ (SUV / MPV)', fuelType: 'Xăng RON 95 / Diesel', literPer100Km: 9.8 },
    { id: '9', label: 'Xe 9 chỗ (VIP / Limousine)', fuelType: 'Dầu Diesel 0.05S', literPer100Km: 10.2 },
    { id: '16', label: 'Xe khách 16 chỗ', fuelType: 'Dầu Diesel 0.05S', literPer100Km: 11.5 },
    { id: '29', label: 'Xe khách 29 chỗ', fuelType: 'Dầu Diesel 0.05S', literPer100Km: 15.0 },
    { id: '45', label: 'Xe khách 45 chỗ', fuelType: 'Dầu Diesel 0.05S', literPer100Km: 26.0 },
    { id: 'dac-chung', label: 'Xe thùng đặc chủng', fuelType: 'Dầu Diesel 0.05S', literPer100Km: 14.5 },
    { id: 'cuu-thuong', label: 'Xe cứu thương chuyên dụng', fuelType: 'Dầu Diesel 0.05S', literPer100Km: 11.5 },
  ],
};

function loadRules() {
  try {
    const raw = localStorage.getItem(RULES_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return DEFAULT_RULES;
}

export default function SettingsPage({ initialTab }) {
  const [tab, setTab] = useState(initialTab || 'users');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [rules, setRules] = useState(() => loadRules());
  const [bgCfg, setBgCfg] = useState(() => loadCampusBgConfig());

  function updateBgCfg(patch) {
    const next = { ...bgCfg, ...patch };
    setBgCfg(next);
    saveCampusBgConfig(next);
  }

  function handleUploadCampusBg(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const nextList = [
        ...(bgCfg.customImages || []),
        { id: `custom-${Date.now()}`, label: file.name, url: String(reader.result) },
      ];
      updateBgCfg({ customImages: nextList });
      setMsg(`Đã thêm ảnh nền "${file.name}" vào thư viện tự động chuyển đổi.`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function removeCustomBg(id) {
    updateBgCfg({ customImages: (bgCfg.customImages || []).filter((x) => x.id !== id) });
  }
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [units, setUnits] = useState([]);
  const [certs, setCerts] = useState([]);
  const [audit, setAudit] = useState({ logs: [], integrity: null });

  const [showAddUser, setShowAddUser] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [newUser, setNewUser] = useState({ hoTen: '', tenDangNhap: '', chucVu: '', matKhau: '123456', maDonVi: '', maVaiTro: '' });

  const [showAddUnit, setShowAddUnit] = useState(false);
  const [newUnit, setNewUnit] = useState({ tenDonVi: '', soDienThoai: '', ghiChu: '' });

  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function loadAll() {
    try {
      const [u, r, un, c, a] = await Promise.all([
        apiFetch('/admin/users'),
        apiFetch('/admin/roles'),
        apiFetch('/admin/units'),
        apiFetch('/admin/iot-certs'),
        apiFetch('/admin/audit'),
      ]);
      setUsers(u);
      setRoles(r);
      setUnits(un);
      setCerts(c);
      setAudit(a);
      setNewUser((prev) => ({
        ...prev,
        maDonVi: prev.maDonVi || String(un[0]?.ma_don_vi || ''),
        maVaiTro: prev.maVaiTro || String(r[0]?.ma_vai_tro || ''),
      }));
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleAddUser(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      setMsg(`Đã tạo tài khoản "${newUser.tenDangNhap}" thành công.`);
      setShowAddUser(false);
      setNewUser({
        hoTen: '',
        tenDangNhap: '',
        chucVu: '',
        matKhau: '123456',
        maDonVi: String(units[0]?.ma_don_vi || ''),
        maVaiTro: String(roles[0]?.ma_vai_tro || ''),
      });
      await loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function toggleUserStatus(u) {
    setErr('');
    setMsg('');
    const next = u.trang_thai === 'HOAT_DONG' ? 'BI_KHOA' : 'HOAT_DONG';
    try {
      await apiFetch(`/admin/users/${u.ma_nguoi_dung}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ trangThai: next }),
      });
      setMsg(next === 'BI_KHOA' ? `Đã khóa tài khoản ${u.ten_dang_nhap}.` : `Đã mở khóa tài khoản ${u.ten_dang_nhap}.`);
      await loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function handleAddUnit(e) {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      await apiFetch('/admin/units', { method: 'POST', body: JSON.stringify(newUnit) });
      setMsg(`Đã thêm đơn vị "${newUnit.tenDonVi}".`);
      setShowAddUnit(false);
      setNewUnit({ tenDonVi: '', soDienThoai: '', ghiChu: '' });
      await loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  async function toggleCert(maXe) {
    setErr('');
    setMsg('');
    try {
      const res = await apiFetch(`/admin/iot-certs/${maXe}/toggle`, { method: 'POST' });
      setMsg(res.cert_status === 'HIEU_LUC' ? 'Đã cấp / khôi phục chứng chỉ bảo mật thiết bị IoT.' : 'Đã thu hồi chứng chỉ bảo mật thiết bị IoT.');
      await loadAll();
    } catch (e2) {
      setErr(e2.message);
    }
  }

  function saveRules(e) {
    e.preventDefault();
    try {
      localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
    } catch {
      // ignore
    }
    setMsg('Đã lưu quy chế & định mức vận hành hệ thống.');
  }

  function updateNorm(id, value) {
    setRules((prev) => ({
      ...prev,
      norms: prev.norms.map((n) => (n.id === id ? { ...n, literPer100Km: Number(value) } : n)),
    }));
  }

  const tabs = [
    { id: 'users', label: `Tài khoản (${users.length})` },
    { id: 'units', label: `Đơn vị (${units.length})` },
    { id: 'iot', label: `Thiết bị GPS (${certs.length})` },
    { id: 'audit', label: 'Nhật ký Audit' },
    { id: 'rules', label: 'Quy chế' },
  ];

  const activeUsersCount = users.filter((u) => u.trang_thai === 'HOAT_DONG').length;
  const lockedUsersCount = users.length - activeUsersCount;
  const validCertsCount = certs.filter((c) => c.cert_status === 'HIEU_LUC').length;

  return (
    <div className="flex flex-col h-full bg-transparent">
      <div className="h-14 px-6 border-b border-[#DCE6F2] flex items-center justify-between bg-white/92 backdrop-blur-xs shrink-0">
        <h2 className="text-[18px] font-semibold text-[#1B2420]">Quản trị hệ thống &amp; Bảo mật</h2>
        <span className="text-[12px] text-[#5E6B64]">Cách ly hoàn toàn khỏi dữ liệu bản đồ GPS</span>
      </div>

      <div className="px-6 border-b border-[#DCE6F2] flex gap-6 bg-white shrink-0 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              setMsg('');
              setErr('');
            }}
            className={`py-3 text-[13.5px] border-b-2 whitespace-nowrap cursor-pointer ${
              tab === t.id
                ? 'border-[#1D5B9B] text-[#1D5B9B] font-semibold'
                : 'border-transparent text-[#5E6B64] hover:text-[#1B2420]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="p-6 space-y-4 overflow-y-auto">
        {msg && <div className="bg-[#EAF2FB] border border-[#B8D2EC] text-[#1D5B9B] px-4 py-2.5 rounded-lg text-[13px]">{msg}</div>}
        {err && <div className="bg-[#FDF5F4] border border-[#E5B8B1] text-[#B84A39] px-4 py-2.5 rounded-lg text-[13px]">{err}</div>}

        {/* TAB 1: Tài khoản & Phân quyền (Rút gọn 4 cột + Thống kê nhanh + Tìm/Lọc) */}
        {tab === 'users' && (() => {
          const q = userSearch.trim().toLowerCase();
          const filteredUsers = users.filter((u) => {
            const matchRole = roleFilter === 'ALL' || String(u.ma_vai_tro) === roleFilter;
            const matchText =
              !q ||
              `${u.ho_ten} ${u.ten_dang_nhap} ${u.ten_don_vi} ${u.ten_vai_tro}`.toLowerCase().includes(q);
            return matchRole && matchText;
          });
          return (
          <div className="space-y-4">
            {/* Dải chỉ số gọn 1 hàng */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-[#D4E3F3] rounded-xl px-4 py-3">
                <div className="text-[11.5px] text-[#5E6B64]">Tổng tài khoản</div>
                <div className="text-[18px] font-semibold text-[#1B2420] mt-0.5">{users.length}</div>
              </div>
              <div className="bg-white border border-[#D4E3F3] rounded-xl px-4 py-3">
                <div className="text-[11.5px] text-[#5E6B64]">Đang hoạt động</div>
                <div className="text-[18px] font-semibold text-[#1D5B9B] mt-0.5">{activeUsersCount}</div>
              </div>
              <div className="bg-white border border-[#D4E3F3] rounded-xl px-4 py-3">
                <div className="text-[11.5px] text-[#5E6B64]">Đang bị khóa</div>
                <div className="text-[18px] font-semibold text-[#B84A39] mt-0.5">{lockedUsersCount}</div>
              </div>
              <div className="bg-white border border-[#D4E3F3] rounded-xl px-4 py-3">
                <div className="text-[11.5px] text-[#5E6B64]">Chứng chỉ GPS hợp lệ</div>
                <div className="text-[18px] font-semibold text-[#1D5B9B] mt-0.5">
                  {validCertsCount}/{certs.length}
                </div>
              </div>
            </div>

            {/* Thanh tìm kiếm & lọc vai trò 1 dòng */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <div className="relative w-60 max-w-full">
                  <Search className="w-3.5 h-3.5 text-[#76827B] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Tìm tên, tài khoản, đơn vị..."
                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#D4DCD7] bg-white text-[12.5px] text-[#1B2420] focus:outline-none focus:border-[#1D5B9B]"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[12.5px] text-[#1B2420] focus:outline-none focus:border-[#1D5B9B]"
                >
                  <option value="ALL">Tất cả vai trò ({users.length})</option>
                  {roles.map((r) => (
                    <option key={r.ma_vai_tro} value={String(r.ma_vai_tro)}>
                      {r.ten_vai_tro}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setShowAddUser((v) => !v)}
                className="h-9 px-3.5 rounded-lg bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[12.5px] font-medium flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddUser ? 'Đóng' : 'Thêm tài khoản'}</span>
              </button>
            </div>

            {showAddUser && (
              <form onSubmit={handleAddUser} className="bg-white border border-[#D4E3F3] rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 text-[13px]">
                <input required placeholder="Họ và tên *" value={newUser.hoTen} onChange={(e) => setNewUser({ ...newUser, hoTen: e.target.value })} className="h-9 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420]" />
                <input required placeholder="Tên đăng nhập *" value={newUser.tenDangNhap} onChange={(e) => setNewUser({ ...newUser, tenDangNhap: e.target.value })} className="h-9 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420]" />
                <input placeholder="Chức vụ" value={newUser.chucVu} onChange={(e) => setNewUser({ ...newUser, chucVu: e.target.value })} className="h-9 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420]" />
                <select value={newUser.maDonVi} onChange={(e) => setNewUser({ ...newUser, maDonVi: e.target.value })} className="h-9 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420]">
                  {units.map((u) => <option key={u.ma_don_vi} value={u.ma_don_vi}>{u.ten_don_vi}</option>)}
                </select>
                <select value={newUser.maVaiTro} onChange={(e) => setNewUser({ ...newUser, maVaiTro: e.target.value })} className="h-9 px-3 rounded-lg border border-[#D4DCD7] bg-white text-[#1B2420]">
                  {roles.map((r) => <option key={r.ma_vai_tro} value={r.ma_vai_tro}>{r.ten_vai_tro}</option>)}
                </select>
                <button type="submit" className="h-9 px-4 rounded-lg bg-[#1D5B9B] hover:bg-[#164B82] text-white font-medium cursor-pointer">
                  Tạo tài khoản (MK: 123456)
                </button>
              </form>
            )}

            <div className="md:hidden space-y-2.5">
              {filteredUsers.map((u, idx) => (
                <MobileAccordionCard
                  key={u.ma_nguoi_dung}
                  defaultOpen={idx === 0}
                  title={u.ho_ten}
                  badge={
                    <span className={`text-[12px] font-semibold ${u.trang_thai === 'HOAT_DONG' ? 'text-[#1D5B9B]' : 'text-[#B84A39]'}`}>
                      {u.trang_thai === 'HOAT_DONG' ? 'Hoạt động' : 'Đã khóa'}
                    </span>
                  }
                  subtitle={`${u.ten_dang_nhap} · ${u.ten_vai_tro}`}
                  fields={[
                    { label: 'Tên đăng nhập', value: u.ten_dang_nhap, highlight: true },
                    { label: 'Chức vụ', value: u.chuc_vu || '—' },
                    { label: 'Vai trò phân quyền', value: u.ten_vai_tro },
                    { label: 'Đơn vị công tác', value: u.ten_don_vi },
                  ]}
                  actions={
                    <button
                      onClick={() => toggleUserStatus(u)}
                      className="h-9 px-3 rounded-xl border border-[#D4DCD7] bg-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {u.trang_thai === 'HOAT_DONG' ? <Lock className="w-3.5 h-3.5 text-[#B84A39]" /> : <Unlock className="w-3.5 h-3.5 text-[#1D5B9B]" />}
                      <span>{u.trang_thai === 'HOAT_DONG' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}</span>
                    </button>
                  }
                />
              ))}
            </div>

            <div className="hidden md:block border border-[#D4E3F3] rounded-xl overflow-hidden bg-white">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#F2F6F4] text-[#2C3E35] font-semibold border-b border-[#D4E3F3]">
                    <th className="py-2.5 px-4">Tài khoản</th>
                    <th className="py-2.5 px-4">Phân quyền</th>
                    <th className="py-2.5 px-4">Trạng thái</th>
                    <th className="py-2.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {filteredUsers.map((u) => (
                    <tr key={u.ma_nguoi_dung} className="hover:bg-[#F9FBFA]">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-[#1B2420]">{u.ho_ten}</span>
                          <code className="text-[11.5px] px-1.5 py-0.5 rounded bg-[#EAF2FB] text-[#1D5B9B] font-semibold">
                            {u.ten_dang_nhap}
                          </code>
                        </div>
                        {u.chuc_vu && <div className="text-[11.5px] text-[#6B7770] mt-0.5">{u.chuc_vu}</div>}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-[#1B2420]">{u.ten_vai_tro}</div>
                        <div className="text-[11.5px] text-[#6B7770]">{u.ten_don_vi}</div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                            u.trang_thai === 'HOAT_DONG' ? 'text-[#1D5B9B]' : 'text-[#B84A39]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.trang_thai === 'HOAT_DONG' ? 'bg-[#1D5B9B]' : 'bg-[#B84A39]'
                            }`}
                          />
                          {u.trang_thai === 'HOAT_DONG' ? 'Hoạt động' : 'Đã khóa'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          onClick={() => toggleUserStatus(u)}
                          className="h-8 px-2.5 rounded-lg border border-[#D4DCD7] bg-white hover:bg-[#F4F8FC] text-[12px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {u.trang_thai === 'HOAT_DONG' ? <Lock className="w-3.5 h-3.5 text-[#B84A39]" /> : <Unlock className="w-3.5 h-3.5 text-[#1D5B9B]" />}
                          <span>{u.trang_thai === 'HOAT_DONG' ? 'Khóa' : 'Mở khóa'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          );
        })()}

        {/* TAB 2: Danh mục đơn vị */}
        {tab === 'units' && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => setShowAddUnit((v) => !v)}
                className="h-9 px-3.5 rounded-md border border-[#D5DDD9] bg-white hover:bg-[#F4F8FC] text-[#1B2420] text-[13px] font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showAddUnit ? 'Đóng' : 'Thêm đơn vị'}</span>
              </button>
            </div>

            {showAddUnit && (
              <form onSubmit={handleAddUnit} className="bg-white border border-[#D4E3F3] rounded-lg p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-[13px]">
                <input required placeholder="Tên khoa / phòng / ban *" value={newUnit.tenDonVi} onChange={(e) => setNewUnit({ ...newUnit, tenDonVi: e.target.value })} className="h-9 px-3 rounded-md border border-[#D5DDD9]" />
                <input placeholder="Số điện thoại" value={newUnit.soDienThoai} onChange={(e) => setNewUnit({ ...newUnit, soDienThoai: e.target.value })} className="h-9 px-3 rounded-md border border-[#D5DDD9]" />
                <input placeholder="Ghi chú" value={newUnit.ghiChu} onChange={(e) => setNewUnit({ ...newUnit, ghiChu: e.target.value })} className="h-9 px-3 rounded-md border border-[#D5DDD9]" />
                <button type="submit" className="h-9 px-4 rounded-md bg-[#1D5B9B] hover:bg-[#164B82] text-white font-medium cursor-pointer">
                  Lưu đơn vị
                </button>
              </form>
            )}

            <div className="border border-[#DCE6F2] rounded-lg overflow-x-auto bg-white">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                    <th className="py-2.5 px-4">Mã</th>
                    <th className="py-2.5 px-4">Tên đơn vị</th>
                    <th className="py-2.5 px-4">Số điện thoại</th>
                    <th className="py-2.5 px-4">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {units.map((u) => (
                    <tr key={u.ma_don_vi} className="hover:bg-[#F9FBFA]">
                      <td className="py-3 px-4 text-[#5E6B64]">DV-{String(u.ma_don_vi).padStart(2, '0')}</td>
                      <td className="py-3 px-4 font-semibold text-[#1B2420]">{u.ten_don_vi}</td>
                      <td className="py-3 px-4">{u.so_dien_thoai || '—'}</td>
                      <td className="py-3 px-4 text-[#5E6B64]">{u.ghi_chu || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: Chứng chỉ bảo mật thiết bị IoT (A7 - UC10) */}
        {tab === 'iot' && (
          <div className="border border-[#DCE6F2] rounded-lg overflow-x-auto bg-white">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                  <th className="py-2.5 px-4">Biển kiểm soát · Loại xe</th>
                  <th className="py-2.5 px-4">Thiết bị GPS/GNSS</th>
                  <th className="py-2.5 px-4">Dấu vân tay TLS (SHA-256)</th>
                  <th className="py-2.5 px-4">Trạng thái chứng chỉ</th>
                  <th className="py-2.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF1EE] bg-white">
                {certs.map((c) => (
                  <tr key={c.ma_xe} className="hover:bg-[#F9FBFA]">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#164B82]">{c.bien_kiem_soat}</div>
                      <div className="text-[12px] text-[#5E6B64]">{c.loai_xe}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-[12.5px] flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-[#5E6B64]" />
                      <span>{c.ma_thiet_bi_iot || 'Chưa gắn thiết bị'}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11.5px] text-[#5E6B64]">{c.fingerprint || '—'}</td>
                    <td
                      className={`py-3 px-4 font-medium ${
                        c.cert_status === 'HIEU_LUC'
                          ? 'text-[#2B7A4B]'
                          : c.cert_status === 'DA_THU_HOI'
                          ? 'text-[#B84A39]'
                          : 'text-[#5E6B64]'
                      }`}
                    >
                      {c.cert_status === 'HIEU_LUC' ? 'Đang hiệu lực' : c.cert_status === 'DA_THU_HOI' ? 'Đã thu hồi' : 'Chưa cấp'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => toggleCert(c.ma_xe)}
                        className={`h-8 px-3 rounded-md text-[12px] font-medium cursor-pointer ${
                          c.cert_status === 'HIEU_LUC'
                            ? 'border border-[#E5B8B1] text-[#B84A39] hover:bg-[#FDF5F4]'
                            : 'bg-[#1D5B9B] hover:bg-[#164B82] text-white'
                        }`}
                      >
                        {c.cert_status === 'HIEU_LUC' ? 'Thu hồi chứng chỉ' : 'Cấp chứng chỉ'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: Nhật ký SHA-256 */}
        {tab === 'audit' && (
          <div className="space-y-4">
            {audit.integrity && (
              <div
                className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-[13px] ${
                  audit.integrity.valid
                    ? 'bg-[#F4F8FC] border-[#A8C7E8] text-[#164B82]'
                    : 'bg-[#FDF5F4] border-[#E5B8B1] text-[#B84A39]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Kiểm tra chuỗi băm niêm phong SHA-256:</strong>{' '}
                  {audit.integrity.valid
                    ? audit.integrity.message
                    : `CẢNH BÁO GÃY CHUỖI tại dòng #${audit.integrity.brokenId}: ${audit.integrity.reason}`}
                </span>
              </div>
            )}

            <div className="border border-[#DCE6F2] rounded-lg overflow-x-auto bg-white">
              <table className="w-full text-left border-collapse text-[12.5px]">
                <thead>
                  <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                    <th className="py-2.5 px-4">#</th>
                    <th className="py-2.5 px-4">Thời gian</th>
                    <th className="py-2.5 px-4">Người thực hiện</th>
                    <th className="py-2.5 px-4">Thao tác · Đối tượng</th>
                    <th className="py-2.5 px-4">Mã băm SHA-256 (16 ký tự đầu)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF1EE] bg-white">
                  {audit.logs.map((l) => (
                    <tr key={l.ma_nhat_ky} className="hover:bg-[#F9FBFA]">
                      <td className="py-2.5 px-4 text-[#5E6B64]">{l.ma_nhat_ky}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap text-[#5E6B64]">{l.thoi_gian}</td>
                      <td className="py-2.5 px-4 font-medium">{l.ten_nguoi_dung}</td>
                      <td className="py-2.5 px-4">
                        <strong className="text-[#164B82]">{l.thao_tac}</strong> · {l.doi_tuong}
                        {l.chi_tiet && <div className="text-[11.5px] text-[#5E6B64]">{l.chi_tiet}</div>}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11.5px] text-[#5E6B64]">
                        {l.ma_bam_hien_tai.slice(0, 16)}…
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: Quy chế & Định mức */}
        {tab === 'rules' && (
          <form onSubmit={saveRules} className="max-w-[820px] space-y-6">
            <div className="bg-white border border-[#DCE6F2] rounded-lg p-5 space-y-4">
              <div className="text-[14px] font-semibold text-[#1B2420]">Ngưỡng cảnh báo & Giám sát vận hành</div>
              <div className="divide-y divide-[#EDF1EE] text-[13px]">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#2C3E35]">Ngưỡng cảnh báo lệch nhiên liệu (F09)</span>
                  <div className="flex items-center gap-2">
                    <input type="number" min="1" max="100" value={rules.fuelAlertPct} onChange={(e) => setRules({ ...rules, fuelAlertPct: Number(e.target.value) })} className="w-20 h-8 px-2.5 rounded-md border border-[#D5DDD9] text-right font-semibold" />
                    <span className="text-[#5E6B64] w-36">% so với định mức</span>
                  </div>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#2C3E35]">Cảnh báo sắp đến hạn đăng kiểm</span>
                  <div className="flex items-center gap-2">
                    <input type="number" min="1" max="180" value={rules.inspectionWarnDays} onChange={(e) => setRules({ ...rules, inspectionWarnDays: Number(e.target.value) })} className="w-20 h-8 px-2.5 rounded-md border border-[#D5DDD9] text-right font-semibold" />
                    <span className="text-[#5E6B64] w-36">ngày trước hạn</span>
                  </div>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#2C3E35]">Ngưỡng cảnh báo quá tốc độ GPS</span>
                  <div className="flex items-center gap-2">
                    <input type="number" min="30" max="150" value={rules.maxSpeedKmh} onChange={(e) => setRules({ ...rules, maxSpeedKmh: Number(e.target.value) })} className="w-20 h-8 px-2.5 rounded-md border border-[#D5DDD9] text-right font-semibold" />
                    <span className="text-[#5E6B64] w-36">km/h</span>
                  </div>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#2C3E35]">Tần suất gửi gói tin GPS chạy nhanh (UC05)</span>
                  <div className="flex items-center gap-2">
                    <input type="number" min="1" max="60" value={rules.gpsIntervalSec} onChange={(e) => setRules({ ...rules, gpsIntervalSec: Number(e.target.value) })} className="w-20 h-8 px-2.5 rounded-md border border-[#D5DDD9] text-right font-semibold" />
                    <span className="text-[#5E6B64] w-36">giây / điểm tọa độ</span>
                  </div>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-[#2C3E35]">Tự động Bắt đầu / Kết thúc chuyến qua cảm biến ACC + GPS (UC04)</span>
                  <span className="text-[12.5px] font-semibold text-[#2B7A4B]">Đang kích hoạt</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-[14px] font-semibold text-[#1B2420]">Bảng định mức tiêu hao nhiên liệu chuẩn</div>
              <div className="border border-[#DCE6F2] rounded-lg overflow-x-auto bg-white">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#EAF2FB] text-[#2C3E35] font-semibold">
                      <th className="py-2.5 px-4">Phân loại phương tiện</th>
                      <th className="py-2.5 px-4">Loại nhiên liệu</th>
                      <th className="py-2.5 px-4 text-right">Định mức (Lít / 100 km)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF1EE] bg-white">
                    {rules.norms.map((n) => (
                      <tr key={n.id} className="hover:bg-[#F9FBFA]">
                        <td className="py-2.5 px-4 font-medium text-[#1B2420]">{n.label}</td>
                        <td className="py-2.5 px-4 text-[#5E6B64]">{n.fuelType}</td>
                        <td className="py-2.5 px-4 text-right">
                          <input type="number" step="0.1" min="1" value={n.literPer100Km} onChange={(e) => updateNorm(n.id, e.target.value)} className="w-24 h-8 px-2.5 rounded-md border border-[#D5DDD9] text-right font-semibold text-[#164B82]" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="submit" className="h-9 px-4 rounded-lg bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[13px] font-medium flex items-center gap-1.5 cursor-pointer">
                <Check className="w-4 h-4" />
                <span>Lưu quy chế</span>
              </button>
            </div>

            {/* Thư viện ảnh nền Học viện tự động cập nhật */}
            <div className="pt-4 border-t border-[#DCE6F2] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[14px] font-semibold text-[#1B2420]">
                  <ImageIcon className="w-4 h-4 text-[#1D5B9B]" />
                  <span>Thư viện ảnh nền Học viện (Tự động chuyển đổi)</span>
                </div>
                <label className="h-8 px-3 rounded-lg border border-[#C2D8EE] bg-[#EAF2FB] hover:bg-[#DCEBFF] text-[#164B82] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm ảnh khuôn viên mới</span>
                  <input type="file" accept="image/*" onChange={handleUploadCampusBg} className="hidden" />
                </label>
              </div>

              <div className="bg-white border border-[#D4E3F3] rounded-xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
                <label className="flex items-center justify-between gap-2">
                  <span className="text-[#2C3E35] font-medium">Tự động chuyển ảnh nền</span>
                  <input
                    type="checkbox"
                    checked={Boolean(bgCfg.autoRotate)}
                    onChange={(e) => updateBgCfg({ autoRotate: e.target.checked })}
                    className="w-4 h-4 accent-[#1D5B9B] cursor-pointer"
                  />
                </label>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#2C3E35]">Chu kỳ chuyển ảnh</span>
                  <select
                    value={bgCfg.intervalSec}
                    onChange={(e) => updateBgCfg({ intervalSec: Number(e.target.value) })}
                    className="h-8 px-2.5 rounded-md border border-[#D4E3F3] bg-white text-[12.5px] font-semibold"
                  >
                    <option value={15}>15 giây</option>
                    <option value={30}>30 giây (Khuyên dùng)</option>
                    <option value={60}>60 giây</option>
                  </select>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#2C3E35]">Lớp phủ trắng ({bgCfg.overlayPct}%)</span>
                  <input
                    type="range"
                    min="72"
                    max="92"
                    value={bgCfg.overlayPct}
                    onChange={(e) => updateBgCfg({ overlayPct: Number(e.target.value) })}
                    className="w-28 accent-[#1D5B9B] cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {getAllCampusBackgrounds(bgCfg).map((img) => (
                  <div key={img.id} className="relative bg-white border border-[#D4E3F3] rounded-xl overflow-hidden">
                    <img src={img.url} alt={img.label} className="w-full h-24 object-cover" />
                    <div className="px-2.5 py-1.5 text-[11.5px] font-medium text-[#1B2420] truncate flex items-center justify-between gap-1">
                      <span className="truncate">{img.label}</span>
                      {!img.builtin && (
                        <button
                          type="button"
                          onClick={() => removeCustomBg(img.id)}
                          className="text-[#B84A39] hover:opacity-80 cursor-pointer shrink-0"
                          title="Xóa ảnh này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
