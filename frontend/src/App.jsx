import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, LogOut, X } from 'lucide-react';
import { apiFetch, getSavedUser, clearSession } from './shared/api';
import { NAV_ITEMS, getDefaultPageForRole } from './shared/rbacConfig';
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

export default function App() {
  const [user, setUser] = useState(() => getSavedUser());
  const [page, setPage] = useState(() => {
    const u = getSavedUser();
    return u ? getDefaultPageForRole(u.role) : 'dashboard';
  });
  const [pendingApprovalCount, setPendingApprovalCount] = useState(0);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [pwdForm, setPwdForm] = useState({ oldPassword: '', newPassword: '', confirm: '' });
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const refreshPendingCount = useCallback(async (activeUser) => {
    const u = activeUser || user;
    if (!u || !['LD_DON_VI', 'BAN_GIAM_DOC', 'LD_PHONG_7', 'LD_PHONG_8'].includes(u.role)) {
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
          setUser(u);
          setPage(getDefaultPageForRole(u.role));
        }}
      />
    );
  }

  const allowedNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const safePage = allowedNav.some((i) => i.id === page) ? page : getDefaultPageForRole(user.role);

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

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-white">
      {/* Left Sidebar matching Institutional Forest-Green Light Theme (#F6F8F7) */}
      <aside className="w-[238px] shrink-0 bg-[#F6F8F7] border-r border-[#E2E7E4] flex flex-col justify-between">
        <div>
          <div className="px-4 pt-5 pb-4 flex flex-col items-center text-center border-b border-[#E8EDE9]">
            <img
              src="/logo-hoc-vien.png"
              alt="Logo Học viện Kỹ thuật và Công nghệ An ninh"
              className="w-16 h-16 rounded-full object-contain mb-2.5"
            />
            <div className="text-[13.5px] font-semibold text-[#1B2420] leading-snug">
              Quản lý phương tiện<br />công vụ
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {allowedNav.map((item) => {
              const Icon = item.icon;
              const active = safePage === item.id;
              const showBadge = item.id === 'approvals' && pendingApprovalCount > 0;
              return (
                <button
                  key={item.id}
                  onClick={() => setPage(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-[13.5px] text-left cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#E3EDE7] text-[#1F4E34] font-semibold'
                      : 'text-[#2C3E35] hover:bg-[#ECF2EE]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {showBadge && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#275D3E] text-white text-[11px] font-semibold inline-flex items-center justify-center shrink-0">
                      {pendingApprovalCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Profile Block + Đổi mật khẩu (F01 / UI-01) */}
        <div className="p-3 border-t border-[#E2E7E4]">
          <div className="flex items-center gap-2 px-1.5 py-1.5">
            <div className="w-9 h-9 rounded-full bg-[#E3EDE7] text-[#1F4E34] text-[13px] font-semibold flex items-center justify-center shrink-0">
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
              className="p-1.5 rounded-md text-[#5E6B64] hover:text-[#1F4E34] hover:bg-[#E3EDE7] cursor-pointer"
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
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 h-full overflow-hidden bg-white">
        {safePage === 'dashboard' && <DashboardPage user={user} onNavigate={setPage} />}
        {safePage === 'requests' && (
          <RequestsPage user={user} mode="requests" onApprovalsChanged={() => refreshPendingCount(user)} />
        )}
        {safePage === 'approvals' && (
          <RequestsPage user={user} mode="approvals" onApprovalsChanged={() => refreshPendingCount(user)} />
        )}
        {safePage === 'dispatch' && <DispatchPage />}
        {safePage === 'map' && <MapPage />}
        {safePage === 'driver' && <DriverPage />}
        {safePage === 'assets' && <AssetsPage />}
        {safePage === 'accounting' && <AccountingPage />}
        {safePage === 'reports' && <ReportsAdminPage user={user} />}
        {safePage === 'settings' && <SettingsPage user={user} />}
      </main>

      {/* Modal Đổi mật khẩu (F01 / UI-01) */}
      {showPwdModal && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <form
            onSubmit={handleChangePassword}
            className="bg-white border border-[#DCE3DF] rounded-xl w-full max-w-[380px] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-semibold text-[#1B2420]">Đổi mật khẩu</div>
              <button
                type="button"
                onClick={() => setShowPwdModal(false)}
                className="p-1 rounded text-[#5E6B64] hover:bg-[#F7F9F8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {pwdMsg && <div className="bg-[#F4F8F5] border border-[#B7D3C2] text-[#1F4E34] px-3 py-2 rounded text-[12.5px]">{pwdMsg}</div>}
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
                className="h-9 px-4 rounded-md bg-[#275D3E] hover:bg-[#1E4A31] text-white text-[13px] font-medium cursor-pointer"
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
