import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, LogOut, X, ChevronDown, ChevronRight, ChevronLeft } from 'lucide-react';
import { apiFetch, getSavedUser, clearSession } from './shared/api';
import { NAV_ITEMS, getDefaultPageForRole } from './shared/rbacConfig';
import { loadCampusBgConfig, getAllCampusBackgrounds } from './shared/campusBackground';
import LoginPage from './features/auth/LoginPage';
import DashboardPage from './features/dashboard/DashboardPage';
import RequestsPage from './features/requests/RequestsPage';
import DispatchPage from './features/dispatch/DispatchPage';
import MapPage from './features/gps-map/MapPage';
import DriverPage from './features/driver/DriverPage';
import AssetsPage from './features/assets/AssetsPage';
import ReportsAdminPage from './features/reports-admin/ReportsAdminPage';
import SettingsPage from './features/settings/SettingsPage';
import AccountingPage from './features/accounting/AccountingPage';
import OrderFormsPage from './features/order-forms/OrderFormsPage';

export default function App() {
  const [user, setUser] = useState(() => getSavedUser());
  const [page, setPage] = useState(() => {
    const u = getSavedUser();
    return u ? getDefaultPageForRole(u.role) : 'dashboard';
  });
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
  const [driverNewOrderCount, setDriverNewOrderCount] = useState(0);
  const [expandedModule, setExpandedModule] = useState(() => {
    const u = getSavedUser();
    return u ? getDefaultPageForRole(u.role) : null;
  });
  const [subTabs, setSubTabs] = useState({});
  const [mobileHomeOpen, setMobileHomeOpen] = useState(true);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [bgConfig, setBgConfig] = useState(() => loadCampusBgConfig());
  const [bgIndex, setBgIndex] = useState(0);

  useEffect(() => {
    const syncBg = () => setBgConfig(loadCampusBgConfig());
    window.addEventListener('t07-bg-updated', syncBg);
    return () => window.removeEventListener('t07-bg-updated', syncBg);
  }, []);

  const campusImages = getAllCampusBackgrounds(bgConfig);

  useEffect(() => {
    if (!bgConfig.autoRotate || campusImages.length <= 1) return undefined;
    const ms = Math.max(8, Number(bgConfig.intervalSec) || 30) * 1000;
    const id = setInterval(() => {
      setBgIndex((prev) => (prev + 1) % campusImages.length);
    }, ms);
    return () => clearInterval(id);
  }, [bgConfig.autoRotate, bgConfig.intervalSec, campusImages.length]);
  const [pwdForm, setPwdForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const refreshPendingCount = useCallback(async (activeUser) => {
    const u = activeUser || user;
    if (!u) {
      setPendingApprovalCount(0);
      setDriverNewOrderCount(0);
      return;
    }
    if (u.role === 'LAI_XE') {
      setPendingApprovalCount(0);
      try {
        const list = await apiFetch('/assignments');
        const unread = list.filter(
          (o) => !o.da_nhan_thong_bao && ['DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(o.trang_thai)
        ).length;
        setDriverNewOrderCount(unread);
      } catch {
        setDriverNewOrderCount(0);
      }
      return;
    }
    setDriverNewOrderCount(0);
    if (!['LD_DON_VI', 'BAN_GIAM_DOC', 'LD_PHONG_7', 'LD_PHONG_8'].includes(u.role)) {
      setPendingApprovalCount(0);
      return;
    }
    try {
      const list = await apiFetch('/requests');
      const count = list.filter((r) => {
        if (u.role === 'LD_DON_VI' || u.role === 'LD_PHONG_8') return r.trang_thai === 'CHO_LD_DON_VI';
        if (u.role === 'BAN_GIAM_DOC') return r.trang_thai === 'CHO_BAN_GIAM_DOC';
        if (u.role === 'LD_PHONG_7') {
          return r.trang_thai === 'CHO_LD_PHONG_7' || (r.trang_thai === 'CHO_LD_DON_VI' && r.ma_don_vi === u.unitId);
        }
        return false;
      }).length;
      setPendingApprovalCount(count);
    } catch {
      setPendingApprovalCount(0);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshPendingCount(user);
    }
  }, [user, page, refreshPendingCount]);

  if (!user) {
    return (
      <LoginPage
        onLogin={(u) => {
          const defPage = getDefaultPageForRole(u.role);
          setUser(u);
          setPage(defPage);
          setExpandedModule(defPage);
          setMobileHomeOpen(true);
        }}
      />
    );
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const safePage = allowedNav.some((i) => i.id === page) ? page : getDefaultPageForRole(user.role);

  function handleModuleClick(item) {
    const hasChildren = Array.isArray(item.children) && item.children.length > 0;
    if (!hasChildren) {
      setPage(item.id);
      setExpandedModule(null);
      return;
    }
    if (expandedModule === item.id) {
      setExpandedModule(null);
    } else {
      setExpandedModule(item.id);
      setPage(item.id);
      if (!subTabs[item.id] && item.children[0]) {
        setSubTabs((prev) => ({ ...prev, [item.id]: item.children[0].id }));
      }
    }
  }

  function handleSubClick(modId, subId) {
    setPage(modId);
    setExpandedModule(modId);
    setSubTabs((prev) => ({ ...prev, [modId]: subId }));
  }

  const initials = (user.fullName || 'ND')
    .split(' ')
    .slice(-2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  function logout() {
    clearSession();
    setPendingApprovalCount(0);
    setUser(null);
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setPwdErr('');
    setPwdMsg('');
    if (pwdForm.newPassword !== pwdForm.confirm) {
      setPwdErr('Xác nhận mật khẩu mới không khớp.');
      return;
    }
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ oldPassword: pwdForm.oldPassword, newPassword: pwdForm.newPassword }),
      });
      setPwdMsg('Đã đổi mật khẩu thành công.');
      setPwdForm({ oldPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setPwdErr(err.message);
    }
  }

  const currentNavItem = allowedNav.find((i) => i.id === safePage);
  const activeSubIdForCurrent = currentNavItem?.children?.length
    ? subTabs[currentNavItem.id] || currentNavItem.children[0].id
    : null;

  const TILE_SUBTITLES = {
    dashboard: 'Điều hành & cảnh báo',
    requests: 'Lập & theo dõi phiếu',
    approvals: pendingApprovalCount > 0 ? `${pendingApprovalCount} phiếu chờ duyệt` : 'Phê duyệt lệnh xe',
    dispatch: 'Lịch ngày & 16 xe',
    map: 'Giám sát trực tiếp',
    driver: driverNewOrderCount > 0 ? `${driverNewOrderCount} lệnh mới` : 'Lệnh xe & đổ xăng',
    assets: 'Đội xe & bảo dưỡng',
    accounting: 'Kinh phí & quyết toán',
    reports: 'Xuất Excel & PDF',
    'order-forms': 'Xem & kiểm soát giấy tờ',
    settings: 'Tài khoản & bảo mật',
  };

  // Với Lái xe & Quản trị viên: bung các mục con chính thành ô vuông lớn + luôn kèm ô Biểu mẫu Lệnh điều xe
  const primaryExpandItem =
    ['LAI_XE', 'QUAN_TRI'].includes(user.role)
      ? allowedNav.find((i) => Array.isArray(i.children) && i.children.length > 0)
      : null;
  const isSingleModuleExpanded = Boolean(primaryExpandItem);
  const mobileTiles = primaryExpandItem
    ? [
        ...primaryExpandItem.children.map((sub) => ({
          key: `${primaryExpandItem.id}:${sub.id}`,
          modId: primaryExpandItem.id,
          subId: sub.id,
          icon: primaryExpandItem.icon,
          label: sub.label,
          sub:
            sub.id === 'orders'
              ? driverNewOrderCount > 0
                ? `${driverNewOrderCount} lệnh mới`
                : 'Nhận lệnh & hành trình'
              : sub.id === 'fuel'
              ? 'Chụp & gửi Kế toán'
              : primaryExpandItem.label,
          badge: sub.id === 'orders' ? driverNewOrderCount : 0,
        })),
        ...allowedNav
          .filter((i) => i.id !== primaryExpandItem.id)
          .map((item) => ({
            key: item.id,
            modId: item.id,
            subId: item.children?.[0]?.id || null,
            icon: item.icon,
            label: item.label,
            sub: TILE_SUBTITLES[item.id] || item.group,
            badge: 0,
          })),
      ]
    : allowedNav.map((item) => ({
        key: item.id,
        modId: item.id,
        subId: item.children?.[0]?.id || null,
        icon: item.icon,
        label: item.label,
        sub: TILE_SUBTITLES[item.id] || (item.children?.length ? `${item.children.length} tính năng` : item.group),
        badge:
          item.id === 'approvals'
            ? pendingApprovalCount
            : item.id === 'driver'
            ? driverNewOrderCount
            : 0,
      }));

  function handleMobileTileClick(tile) {
    setPage(tile.modId);
    setExpandedModule(tile.modId);
    if (tile.subId) {
      setSubTabs((prev) => ({ ...prev, [tile.modId]: tile.subId }));
    }
    setMobileHomeOpen(false);
  }

  const sidebarContent = (
    <>
      <div className="flex flex-col min-h-0 flex-1">
        <div className="px-5 pt-5 pb-4 flex flex-col items-center text-center border-b border-[#E2EBF4] shrink-0">
          <img
            src="/logo-hoc-vien.png"
            alt="Logo Học viện Kỹ thuật và Công nghệ An ninh"
            className="w-16 h-16 rounded-full object-contain mb-2.5"
          />
          <div className="text-center px-1 leading-snug">
            <div className="text-[12px] font-medium text-[#5E6B64]">Phần mềm</div>
            <div className="text-[14.5px] font-bold text-[#1B2420] mt-0.5">Quản lý phương tiện Công vụ</div>
          </div>
        </div>

        <nav className="px-3 py-3.5 space-y-1 no-scrollbar overflow-y-auto flex-1">
          {allowedNav.map((item) => {
            const Icon = item.icon;
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            const isModActive = safePage === item.id;
            const isOpen = hasChildren && expandedModule === item.id;
            const badgeCount =
              item.id === 'approvals'
                ? pendingApprovalCount
                : item.id === 'driver'
                ? driverNewOrderCount
                : 0;
            const activeSubId = subTabs[item.id] || item.children?.[0]?.id;

            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => handleModuleClick(item)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-[14.5px] text-left cursor-pointer transition-colors ${
                    isModActive
                      ? 'bg-[#E3EFFB] text-[#164B82] font-semibold'
                      : 'text-[#2C3E35] hover:bg-[#EAF2FB] font-medium'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isModActive ? 'text-[#1D5B9B]' : 'text-[#5A6B62]'
                      }`}
                      strokeWidth={1.8}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {badgeCount > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#1D5B9B] text-white text-[11px] font-semibold inline-flex items-center justify-center">
                        {badgeCount}
                      </span>
                    )}
                    {hasChildren && (
                      <span className="text-[#5E6B64]">
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </span>
                    )}
                  </span>
                </button>

                {hasChildren && (
                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="mt-1 ml-5 pl-3 border-l-[1.5px] border-[#C2D8EE] space-y-0.5 pb-1.5">
                        {item.children.map((sub) => {
                          const subActive = isModActive && activeSubId === sub.id;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => handleSubClick(item.id, sub.id)}
                              className={`w-full text-left px-3 py-2 rounded-lg text-[13.5px] cursor-pointer transition-colors ${
                                subActive
                                  ? 'bg-white text-[#164B82] font-semibold border border-[#C2D8EE]'
                                  : 'text-[#4B5751] hover:bg-[#EAF2FB] hover:text-[#1B2420]'
                              }`}
                            >
                              {sub.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>

      {/* Bottom User Profile Block + Đổi mật khẩu (F01 / UI-01) */}
      <div className="p-3 border-t border-[#DCE6F2]">
        <div className="flex items-center gap-2 px-1.5 py-1.5">
          <div className="w-9 h-9 rounded-full bg-[#E3EFFB] text-[#164B82] text-[13px] font-semibold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-[#1B2420] truncate">{user.fullName}</div>
            <div className="text-[11.5px] text-[#5E6B64] truncate">{user.roleName}</div>
          </div>
          <button
            onClick={() => {
              setShowPwdModal(true);
              setPwdMsg('');
              setPwdErr('');
            }}
            title="Đổi mật khẩu"
            className="p-1.5 rounded-md text-[#5E6B64] hover:text-[#164B82] hover:bg-[#E3EFFB] cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
          </button>
          <button
            onClick={logout}
            title="Đăng xuất"
            className="p-1.5 rounded-md text-[#5E6B64] hover:text-[#B84A39] hover:bg-[#FDF5F4] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="h-screen w-screen flex flex-col lg:flex-row overflow-hidden bg-white">
      {/* MOBILE KIỂU 2: Màn hình thứ nhất — Trang chủ T07 + Lưới ô vuông kiểu VNeID to rõ, khoa học (< 1024px) */}
      {mobileHomeOpen && (
        <div className="lg:hidden flex flex-col h-full w-full bg-[#F4F8FC] overflow-hidden">
          {/* Header Banner T07: Logo Học viện + Tên đầy đủ + Tên phần mềm chuẩn bản web máy tính + Thẻ cán bộ cân đối */}
          <div className="px-4 pt-5 pb-4 bg-[#1D5B9B] text-white shrink-0 shadow-sm">
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-full bg-white p-1 shrink-0 shadow-sm flex items-center justify-center">
                <img
                  src="/logo-hoc-vien.png"
                  alt="Logo Học viện Kỹ thuật và Công nghệ An ninh"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11.5px] font-semibold uppercase tracking-wide text-[#DCEBFF] leading-snug">
                  Học viện Kỹ thuật và Công nghệ An ninh
                </div>
                <div className="mt-1 leading-tight">
                  <div className="text-[12px] font-medium text-white/85">Phần mềm</div>
                  <div className="text-[16.5px] font-bold text-white mt-0.5">
                    Quản lý phương tiện Công vụ
                  </div>
                </div>
              </div>
            </div>

            {/* Thẻ thông tin cán bộ cân đối kích thước & vị trí */}
            <div className="mt-4 bg-white/12 border border-white/18 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white text-[#164B82] text-[13px] font-bold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0 leading-snug">
                  <div className="text-[13.5px] font-bold text-white truncate">{user.fullName}</div>
                  <div className="text-[11.5px] text-[#DCEBFF] truncate">{user.roleName}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setShowPwdModal(true);
                    setPwdMsg('');
                    setPwdErr('');
                  }}
                  title="Đổi mật khẩu"
                  className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={logout}
                  title="Đăng xuất"
                  className="w-8 h-8 rounded-xl bg-white/15 hover:bg-[#B84A39] text-white flex items-center justify-center cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Lưới ô vuông kiểu VNeID 2 cột — ô lớn, thoáng, rõ chữ & số liệu */}
          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[12.5px] font-bold uppercase tracking-wider text-[#4F6158]">
                Danh mục tác vụ
              </span>
              <span className="text-[12px] font-medium text-[#1D5B9B] bg-[#E3EFFB] px-2.5 py-0.5 rounded-full">
                {mobileTiles.length} chức năng
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              {mobileTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.key}
                    type="button"
                    onClick={() => handleMobileTileClick(tile)}
                    className="relative bg-white border border-[#D4E3F3] hover:border-[#1D5B9B] active:scale-[0.98] rounded-2xl p-4.5 text-left flex flex-col justify-between min-h-[132px] shadow-2xs transition-all cursor-pointer"
                  >
                    {tile.badge > 0 && (
                      <span className="absolute top-3.5 right-3.5 min-w-[24px] h-6 px-1.5 rounded-full bg-[#1D5B9B] text-white text-[12px] font-bold flex items-center justify-center">
                        {tile.badge}
                      </span>
                    )}
                    <div className="w-12 h-12 rounded-2xl bg-[#EAF2FB] text-[#1D5B9B] flex items-center justify-center">
                      <Icon className="w-6 h-6" strokeWidth={1.85} />
                    </div>
                    <div className="mt-3">
                      <div className="text-[15.5px] font-bold text-[#1B2420] leading-snug">
                        {tile.label}
                      </div>
                      <div className="text-[12px] text-[#5E6B64] mt-1 leading-tight">
                        {tile.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE KIỂU 2: Thanh tiêu đề + Nút ← Quay lại khi đã mở vào 1 tính năng (< 1024px) */}
      {!mobileHomeOpen && (
        <div className="lg:hidden bg-white border-b border-[#DCE6F2] shrink-0 z-30">
          <header className="h-14 px-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileHomeOpen(true)}
                aria-label="Quay lại Trang chủ"
                className="w-10 h-10 rounded-xl bg-[#F4F8FC] border border-[#D4E3F3] text-[#164B82] flex items-center justify-center shrink-0 active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" strokeWidth={2.2} />
              </button>
              <div className="min-w-0 leading-tight">
                <div className="text-[15.5px] font-bold text-[#1B2420] truncate">
                  {currentNavItem?.label || 'Hệ thống T07'}
                </div>
                <div className="text-[11.5px] text-[#5E6B64] truncate">
                  Bấm ← để về Trang chủ ô vuông
                </div>
              </div>
            </div>
            <img
              src="/logo-hoc-vien.png"
              alt="Logo T07"
              className="w-8 h-8 rounded-full object-contain shrink-0"
            />
          </header>

          {/* Thanh chọn nhanh mục con nếu phân hệ có nhiều tab (vd: Điều phối xe, Kế toán) */}
          {currentNavItem?.children?.length > 0 && !isSingleModuleExpanded && (
            <div className="px-3 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {currentNavItem.children.map((sub) => {
                const subActive = activeSubIdForCurrent === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleSubClick(currentNavItem.id, sub.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12.5px] whitespace-nowrap cursor-pointer transition-colors ${
                      subActive
                        ? 'bg-[#1D5B9B] text-white font-semibold'
                        : 'bg-[#F4F8FC] text-[#4B5751] border border-[#DCE6F2]'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Desktop Left Sidebar: Vertical Single-Open Push-Down Accordion (No Scrollbar, Crisp SVG, Larger Typography) */}
      <aside className="hidden lg:flex w-[272px] shrink-0 bg-[#F4F8FC] border-r border-[#DCE6F2] flex-col justify-between h-full">
        {sidebarContent}
      </aside>

      {/* Main Content Area với nền ảnh Học viện KT&CN An ninh tự động chuyển mượt (cross-fade) */}
      <main
        className={`${mobileHomeOpen ? 'hidden lg:block' : 'block'} flex-1 min-w-0 h-full overflow-hidden relative bg-[#F4F8FC]`}
      >
        {campusImages.map((img, idx) => (
          <div
            key={img.id}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out pointer-events-none ${
              idx === bgIndex % campusImages.length ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ backgroundImage: `url('${img.url}')` }}
          />
        ))}
        <div
          className="absolute inset-0 backdrop-blur-[1.2px] pointer-events-none transition-colors duration-300"
          style={{ backgroundColor: `rgba(255, 255, 255, ${((bgConfig.overlayPct ?? 84) / 100).toFixed(2)})` }}
        />
        <div className="relative z-10 h-full w-full overflow-hidden">
          {safePage === 'dashboard' && <DashboardPage user={user} onNavigate={setPage} />}
          {safePage === 'requests' && (
            <RequestsPage user={user} mode="requests" onApprovalsChanged={() => refreshPendingCount(user)} />
          )}
          {safePage === 'approvals' && (
            <RequestsPage user={user} mode="approvals" onApprovalsChanged={() => refreshPendingCount(user)} />
          )}
          {safePage === 'dispatch' && <DispatchPage initialTab={subTabs.dispatch} />}
          {safePage === 'map' && <MapPage />}
          {safePage === 'driver' && (
            <DriverPage initialTab={subTabs.driver} onOrdersChanged={() => refreshPendingCount(user)} />
          )}
          {safePage === 'assets' && <AssetsPage initialTab={subTabs.assets} />}
          {safePage === 'accounting' && <AccountingPage initialTab={subTabs.accounting} />}
          {safePage === 'reports' && <ReportsAdminPage user={user} />}
          {safePage === 'order-forms' && <OrderFormsPage user={user} />}
          {safePage === 'settings' && <SettingsPage user={user} initialTab={subTabs.settings} />}
        </div>
      </main>

      {/* Modal Đổi mật khẩu (F01 / UI-01) */}
      {showPwdModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleChangePassword}
            className="bg-white border border-[#D4E3F3] rounded-xl w-full max-w-[380px] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold text-[#1B2420]">Đổi mật khẩu</div>
              <button
                type="button"
                onClick={() => setShowPwdModal(false)}
                className="p-1 rounded text-[#5E6B64] hover:bg-[#F4F8FC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {pwdMsg && <div className="bg-[#F4F8FC] border border-[#A8C7E8] text-[#164B82] px-3 py-2 rounded text-[12.5px]">{pwdMsg}</div>}
            {pwdErr && <div className="bg-[#FDF5F4] border border-[#E5B8B1] text-[#B84A39] px-3 py-2 rounded text-[12.5px]">{pwdErr}</div>}
            <div className="space-y-3 text-[13px]">
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Mật khẩu hiện tại</label>
                <input
                  type="password"
                  required
                  value={pwdForm.oldPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, oldPassword: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Mật khẩu mới (tối thiểu 6 ký tự)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwdForm.newPassword}
                  onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9]"
                />
              </div>
              <div>
                <label className="block text-[12px] text-[#5E6B64] mb-1">Nhập lại mật khẩu mới</label>
                <input
                  type="password"
                  required
                  value={pwdForm.confirm}
                  onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-[#D5DDD9]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPwdModal(false)}
                className="h-9 px-3.5 rounded-md border border-[#D5DDD9] text-[13px] cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-md bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[13px] font-medium cursor-pointer"
              >
                Lưu mật khẩu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
