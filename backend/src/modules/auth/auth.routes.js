const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../../config/db');
const { signAccessToken, revokeToken } = require('../../../../auth-jwt/jwt.service');
const { authenticate } = require('../../../../auth-jwt/rbac.middleware');
const {
  createRateLimiter,
  createLoginLockout,
  validateStrongPassword,
} = require('../../../../auth-jwt/security.middleware');
const { appendAuditLog } = require('../../shared/audit.service');

const router = express.Router();
const loginRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 10,
  message: 'Quá nhiều lần đăng nhập từ địa chỉ IP này',
});
const plateRateLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 15,
  message: 'Quá nhiều lượt quét biển số từ địa chỉ IP này',
});
const loginLockout = createLoginLockout({ maxAttempts: 5, lockDurationMs: 15 * 60 * 1000 });

// POST /api/auth/resolve-plate — Khớp biển số công vụ -> tài khoản Lái xe (chỉ role LAI_XE)
router.post('/resolve-plate', plateRateLimiter, async (req, res) => {
  const rawPlate = String(req.body?.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!rawPlate) return res.status(400).json({ error: 'Thiếu biển kiểm soát hợp lệ' });
  try {
    const { rows } = await pool.query(
      `SELECT pt.ma_xe, pt.bien_kiem_soat, pt.loai_xe, pt.ma_thiet_bi_iot,
              lx.ma_lai_xe, lx.ho_ten AS driver_name, lx.hang_gplx,
              nd.ten_dang_nhap, nd.trang_thai AS user_status, vt.ma_code
       FROM phuong_tien pt
       LEFT JOIN lenh_dieu_xe ldx
         ON ldx.ma_xe = pt.ma_xe AND ldx.trang_thai IN ('DANG_THUC_HIEN', 'DA_BAN_HANH')
       LEFT JOIN lai_xe lx ON lx.ma_lai_xe = ldx.ma_lai_xe
       LEFT JOIN nguoi_dung nd ON nd.ma_nguoi_dung = lx.ma_nguoi_dung
       LEFT JOIN vai_tro vt ON vt.ma_vai_tro = nd.ma_vai_tro
       WHERE REPLACE(REPLACE(UPPER(pt.bien_kiem_soat), '-', ''), '.', '') = $1
       LIMIT 1`,
      [rawPlate]
    );
    const row = rows[0];
    if (!row) return res.status(404).json({ error: 'Không tìm thấy phương tiện trong danh mục T07' });
    if (!row.ten_dang_nhap || row.user_status !== 'HOAT_DONG' || row.ma_code !== 'LAI_XE') {
      return res.status(404).json({ error: `Xe ${row.bien_kiem_soat} chưa có tài khoản lái xe đang phân công` });
    }
    return res.json({
      username: row.ten_dang_nhap,
      driverName: row.driver_name,
      licenseClass: row.hang_gplx,
      vehicle: {
        ma_xe: row.ma_xe,
        bien_kiem_soat: row.bien_kiem_soat,
        loai_xe: row.loai_xe,
        ma_thiet_bi_iot: row.ma_thiet_bi_iot,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Lỗi tra cứu phương tiện' });
  }
});

// POST /api/auth/login — Khoa cung unit_id & role + Rate Limit + Lockout 5 lan sai
router.post('/login', loginRateLimiter, async (req, res) => {
  const { username, password, scannedPlate } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu' });
  }
  const cleanUser = String(username).trim();
  const lockStatus = loginLockout.isLocked(cleanUser);
  if (lockStatus.locked) {
    return res.status(423).json({
      error: `Tài khoản đang bị khóa tạm thời do nhập sai nhiều lần. Vui lòng thử lại sau ${Math.ceil(lockStatus.remainingSec / 60)} phút.`,
    });
  }

  try {
    const { rows } = await pool.query(
      `SELECT nd.*, vt.ma_code, vt.ten_vai_tro, dv.ten_don_vi, dv.ma_ky_hieu
       FROM nguoi_dung nd
       JOIN vai_tro vt ON nd.ma_vai_tro = vt.ma_vai_tro
       JOIN don_vi dv  ON nd.ma_don_vi  = dv.ma_don_vi
       WHERE nd.ten_dang_nhap = $1`,
      [cleanUser]
    );
    const user = rows[0];
    if (!user || !bcrypt.compareSync(password, user.mat_khau_bam)) {
      const fail = loginLockout.recordFailure(cleanUser);
      if (fail.justLocked) {
        await appendAuditLog({
          userId: user?.ma_nguoi_dung || null,
          userName: user?.ho_ten || cleanUser,
          action: 'CANH_BAO_BRUTE_FORCE',
          target: cleanUser,
          detail: `Khóa tạm ${fail.lockMinutes} phút sau ${fail.attempts} lần đăng nhập sai liên tiếp`,
          ip: req.ip,
        }).catch(() => {});
      }
      return res.status(401).json({
        error: fail.justLocked
          ? `Nhập sai quá 5 lần. Tài khoản tạm khóa ${fail.lockMinutes} phút.`
          : `Sai tên đăng nhập hoặc mật khẩu (còn ${fail.remainingAttempts} lần thử)`,
      });
    }
    if (user.trang_thai !== 'HOAT_DONG') {
      return res.status(403).json({ error: 'Tài khoản đã bị khóa, vui lòng liên hệ Quản trị hệ thống' });
    }

    loginLockout.clearFailures(cleanUser);
    const token = signAccessToken(user);
    await appendAuditLog({
      userId: user.ma_nguoi_dung,
      userName: user.ho_ten,
      action: scannedPlate ? 'DANG_NHAP_QUET_BIEN_SO' : 'DANG_NHAP',
      target: scannedPlate ? `${user.ten_dang_nhap} (${scannedPlate})` : user.ten_dang_nhap,
      detail: `Đăng nhập vai trò ${user.ten_vai_tro} (${user.ten_don_vi})`,
      ip: req.ip,
    });

    return res.json({
      token,
      user: {
        id: user.ma_nguoi_dung,
        username: user.ten_dang_nhap,
        fullName: user.ho_ten,
        title: user.chuc_vu,
        role: user.ma_code,
        roleName: user.ten_vai_tro,
        unitId: user.ma_don_vi,
        unitCode: user.ma_ky_hieu,
        unitName: user.ten_don_vi,
      },
    });
  } catch {
    return res.status(500).json({ error: 'Lỗi xác thực hệ thống' });
  }
});

// POST /api/auth/logout — Thu hồi JWT ngay lập tức (Blacklist jti)
router.post('/logout', authenticate, async (req, res) => {
  revokeToken(req.user.jti, req.user.exp);
  await appendAuditLog({
    userId: req.user.id,
    userName: req.user.fullName,
    action: 'DANG_XUAT',
    target: req.user.username,
    detail: 'Đăng xuất và thu hồi JWT phiên hiện tại',
    ip: req.ip,
  }).catch(() => {});
  return res.json({ ok: true });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// POST /api/auth/change-password — Bắt buộc mật khẩu mạnh & thu hồi token cũ
router.post('/change-password', authenticate, async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới' });
  }
  if (oldPassword === newPassword) {
    return res.status(400).json({ error: 'Mật khẩu mới không được trùng mật khẩu hiện tại' });
  }
  const policy = validateStrongPassword(newPassword);
  if (!policy.valid) {
    return res.status(400).json({ error: policy.reason });
  }
  try {
    const { rows } = await pool.query('SELECT mat_khau_bam FROM nguoi_dung WHERE ma_nguoi_dung = $1', [req.user.id]);
    const user = rows[0];
    if (!user || !bcrypt.compareSync(oldPassword, user.mat_khau_bam)) {
      return res.status(400).json({ error: 'Mật khẩu hiện tại không chính xác' });
    }
    const newHash = bcrypt.hashSync(newPassword, 12);
    await pool.query('UPDATE nguoi_dung SET mat_khau_bam = $1 WHERE ma_nguoi_dung = $2', [newHash, req.user.id]);
    revokeToken(req.user.jti, req.user.exp);
    await appendAuditLog({
      userId: req.user.id,
      userName: req.user.fullName,
      action: 'DOI_MAT_KHAU',
      target: req.user.username,
      detail: 'Đổi mật khẩu mạnh thành công & thu hồi phiên JWT cũ',
      ip: req.ip,
    });
    return res.json({ ok: true, reloginRequired: true });
  } catch {
    return res.status(500).json({ error: 'Lỗi đổi mật khẩu' });
  }
});

module.exports = router;
