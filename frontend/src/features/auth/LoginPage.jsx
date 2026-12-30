import React, { useEffect, useState } from 'react';
import { LogIn, ScanLine, CheckCircle2 } from 'lucide-react';
import { apiFetch, setSession } from '../../shared/api';
import PlateScannerModal from './PlateScannerModal';

const DEMO_ACCOUNTS = [
  { label: 'Cán bộ / Giảng viên', user: 'canbo', sub: 'P7: Đội xe / KT · P8: TC' },
  { label: 'Lãnh đạo đơn vị', user: 'lddonvi', sub: 'Trưởng / Phó đơn vị' },
  { label: 'Ban Giám đốc', user: 'bangiamdoc', sub: 'Ký duyệt chủ trương' },
  { label: 'Lái xe (Theo BKS)', user: 'laixe1', sub: 'Chọn tài xế & biển số' },
  { label: 'Quản trị hệ thống', user: 'admin', sub: 'Tài khoản & Audit' },
];

const DRIVER_ACCOUNTS = [
  { user: 'laixe1', label: 'Nguyễn Văn Tài · 80A-012.34 (Fortuner 7 chỗ)' },
  { user: 'laixe2', label: 'Phạm Đức Mạnh · 80A-018.56 (Pajero 7 chỗ)' },
  { user: 'laixe3', label: 'Hoàng Văn Bình · 80A-025.68 (Camry 4 chỗ)' },
  { user: 'laixe4', label: 'Vũ Đình Kiên · 80A-077.12 (County 29 chỗ)' },
];

export default function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('canbo');
  const [password, setPassword] = useState('123456');
  const [units, setUnits] = useState([]);
  const [unitId, setUnitId] = useState('2');
  const [subTeam, setSubTeam] = useState('DOI_XE');
  const [showScanner, setShowScanner] = useState(false);
  const [scannedInfo, setScannedInfo] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch('/units')
      .then((list) => setUnits((list || []).filter((u) => u.ma_ky_hieu !== 'BGD')))
      .catch(() => {});
  }, []);

  const needsUnitPicker = ['canbo', 'lddonvi'].includes(username.trim().toLowerCase());
  const isDriverAccount = DRIVER_ACCOUNTS.some((d) => d.user === username.trim().toLowerCase());
  const selectedUnitObj = units.find((u) => String(u.ma_don_vi) === String(unitId));
  const needsP7SubTeam = username.trim().toLowerCase() === 'canbo' && selectedUnitObj?.ma_ky_hieu === 'P7';

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username,
          password,
          ...(needsUnitPicker ? { unitId: Number(unitId) } : {}),
          ...(needsP7SubTeam ? { subTeam } : {}),
          ...(scannedInfo ? { scannedPlate: scannedInfo.vehicle.bien_kiem_soat } : {}),
        }),
      });
      setSession(data.token, data.user);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen w-full relative flex flex-col lg:flex-row items-center justify-between p-5 lg:px-10 lg:py-7 gap-6 bg-cover bg-[center_58%] bg-no-repeat overflow-y-auto"
      style={{ backgroundImage: "url('/bg-hoc-vien.jpg')" }}
    >
      {/* Lớp phủ nhẹ cân bằng tương phản trên/dưới, giữ trọn độ sáng ảnh khuôn viên */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0C2116]/30 via-transparent to-[#0C2116]/70 pointer-events-none" />

      {/* Bên trái: Cụm Logo Bộ Công an & Logo Học viện ở trên, Tiêu đề ở dưới */}
      <div className="relative z-10 hidden lg:flex flex-col justify-between self-stretch flex-1 pr-6">
        <div className="inline-flex items-center gap-3.5 self-start bg-white/92 backdrop-blur-md border border-white/70 rounded-xl px-4 py-2.5 shadow-sm">
          <div className="flex items-center gap-2 shrink-0">
            <img
              src="/logo-bo-cong-an.png"
              alt="Logo Bộ Công an"
              className="w-12 h-12 object-contain"
            />
            <div className="h-8 w-px bg-[#D5DDD9]" />
            <img
              src="/logo-hoc-vien.png"
              alt="Logo Học viện Kỹ thuật và Công nghệ An ninh"
              className="w-11 h-11 rounded-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5E6B64]">
              Bộ Công an
            </div>
            <div className="text-[14px] font-bold text-[#164B82] tracking-tight">
              HỌC VIỆN KỸ THUẬT VÀ CÔNG NGHỆ AN NINH
            </div>
          </div>
        </div>

        <div className="max-w-lg text-white pb-1">
          <div className="inline-block px-2.5 py-0.5 rounded bg-white/15 backdrop-blur-sm border border-white/25 text-[11.5px] font-medium tracking-wide uppercase mb-2">
            Cổng điều hành nội bộ · T07
          </div>
          <h2 className="text-[26px] font-bold leading-tight tracking-tight drop-shadow-sm">
            Hệ thống Quản lý Phương tiện Công vụ
          </h2>
          <p className="text-[13.5px] text-white/90 mt-1.5 leading-relaxed">
            Số hóa quy trình đề nghị xe, phê duyệt điện tử nhiều cấp và điều phối phương tiện tập trung toàn Học viện.
          </p>
        </div>
      </div>

      {/* Bên phải: Thẻ Đăng nhập nổi gọn gàng, chừa khoảng thở nền ảnh xung quanh */}
      <div className="relative z-10 w-full max-w-[400px] shrink-0 bg-white/96 backdrop-blur-md border border-white/80 rounded-2xl px-6 py-6 shadow-2xl">
        <div className="w-full">
          <div className="flex flex-col items-center text-center mb-5">
            <div className="flex items-center gap-2.5 mb-2.5">
              <img
                src="/logo-bo-cong-an.png"
                alt="Logo Bộ Công an"
                className="w-12 h-12 object-contain lg:hidden"
              />
              <img
                src="/logo-hoc-vien.png"
                alt="Logo Học viện Kỹ thuật và Công nghệ An ninh"
                className="w-14 h-14 rounded-full object-contain"
              />
            </div>
            <h1 className="text-[17px] font-semibold text-[#1B2420] leading-snug">
              Phần mềm Quản lý phương tiện Công vụ
            </h1>
            <p className="text-[12.5px] text-[#5E6B64] mt-0.5">
              Đăng nhập bằng tài khoản đơn vị được cấp
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[12.5px] font-medium text-[#2C3E35] mb-1">Tài khoản</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] text-[13.5px] focus:outline-none focus:border-[#1D5B9B]"
                placeholder="Nhập tên đăng nhập"
                required
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-[#2C3E35] mb-1">Mật khẩu</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] text-[13.5px] focus:outline-none focus:border-[#1D5B9B]"
                placeholder="••••••"
                required
              />
            </div>

            {isDriverAccount && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-[12.5px] font-medium text-[#2C3E35]">
                    Tài xế &amp; Biển kiểm soát phụ trách
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowScanner(true)}
                    className="text-[12px] font-semibold text-[#164B82] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ScanLine className="w-3.5 h-3.5" />
                    <span>Quét biển số xe</span>
                  </button>
                </div>
                <select
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setScannedInfo(null);
                  }}
                  className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] focus:outline-none focus:border-[#1D5B9B]"
                >
                  {DRIVER_ACCOUNTS.map((d) => (
                    <option key={d.user} value={d.user}>
                      {d.label}
                    </option>
                  ))}
                </select>
                {scannedInfo && (
                  <div className="flex items-center gap-1.5 text-[12px] text-[#164B82] bg-[#F4F8FC] border border-[#A8C7E8] rounded-lg px-2.5 py-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Đã quét BKS <strong>{scannedInfo.vehicle.bien_kiem_soat}</strong> → {scannedInfo.driverName} (nhập PIN/mật khẩu để vào)
                    </span>
                  </div>
                )}
              </div>
            )}

            {needsUnitPicker && units.length > 0 && (
              <div>
                <label className="block text-[12.5px] font-medium text-[#2C3E35] mb-1">
                  Đơn vị công tác ({username === 'lddonvi' ? 'Trưởng / Phó đơn vị' : 'Thuộc đơn vị'})
                </label>
                <select
                  value={unitId}
                  onChange={(e) => setUnitId(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#D5DDD9] bg-white text-[13px] focus:outline-none focus:border-[#1D5B9B]"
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
            )}

            {needsP7SubTeam && (
              <div>
                <label className="block text-[12.5px] font-medium text-[#2C3E35] mb-1">
                  Đội công tác thuộc Phòng 7 (Phòng Hậu cần)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTeam('DOI_XE')}
                    className={`h-8 px-2.5 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors ${
                      subTeam === 'DOI_XE'
                        ? 'bg-[#E3EFFB] border-[#1D5B9B] text-[#164B82]'
                        : 'bg-white border-[#D5DDD9] text-[#2C3E35] hover:bg-[#F4F8FC]'
                    }`}
                  >
                    Đội xe (Điều phối)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTeam('DOI_KE_TOAN')}
                    className={`h-8 px-2.5 rounded-lg border text-[12px] font-medium cursor-pointer transition-colors ${
                      subTeam === 'DOI_KE_TOAN'
                        ? 'bg-[#E3EFFB] border-[#1D5B9B] text-[#164B82]'
                        : 'bg-white border-[#D5DDD9] text-[#2C3E35] hover:bg-[#F4F8FC]'
                    }`}
                  >
                    Đội Kế toán (Thống kê)
                  </button>
                </div>
              </div>
            )}

            {error && (
              <div className="text-[12.5px] text-[#B84A39] bg-[#FDF5F4] border border-[#E5B8B1] rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-[#1D5B9B] hover:bg-[#164B82] text-white text-[13.5px] font-medium rounded-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 mt-1"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Đang đăng nhập...' : 'Đăng nhập'}</span>
            </button>

            {isDriverAccount && (
              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="w-full h-9 border border-[#1D5B9B] text-[#164B82] hover:bg-[#F4F8FC] text-[13px] font-medium rounded-lg flex items-center justify-center gap-2 cursor-pointer"
              >
                <ScanLine className="w-4 h-4" />
                <span>Quét biển số xe (Đăng nhập Lái xe)</span>
              </button>
            )}
          </form>

          <div className="mt-5 pt-4 border-t border-[#DCE6F2]">
            <div className="text-[11.5px] text-[#5E6B64] mb-2">
              Tài khoản kiểm thử nhanh (mật khẩu: <strong className="text-[#1B2420]">123456</strong>):
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.user}
                  type="button"
                  onClick={() => {
                    setUsername(acc.user);
                    setPassword('123456');
                  }}
                  className={`text-left px-2.5 py-1.5 rounded-lg border text-[11.5px] cursor-pointer transition-colors ${
                    username === acc.user
                      ? 'bg-[#E3EFFB] border-[#1D5B9B] text-[#164B82]'
                      : 'bg-[#F4F8FC] border-[#D4E3F3] text-[#1B2420] hover:bg-[#EEF3F0]'
                  }`}
                >
                  <div className="font-semibold leading-tight">{acc.label}</div>
                  <div className="text-[10.5px] text-[#5E6B64] truncate mt-0.5">{acc.sub}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showScanner && (
        <PlateScannerModal
          onClose={() => setShowScanner(false)}
          onResolved={(info) => {
            setUsername(info.username);
            setScannedInfo(info);
            setShowScanner(false);
          }}
        />
      )}
    </div>
  );
}
