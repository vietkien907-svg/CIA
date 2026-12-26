const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../../config/db');
const { signAccessToken } = require('../../../../auth-jwt/jwt.service');
const { authenticate } = require('../../../../auth-jwt/rbac.middleware');
const { appendAuditLog } = require('../../shared/audit.service');

const router = express.Router();

// POST /api/auth/login — Khoa cung unit_id & role theo tai khoan trong Supabase
router.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu' });
  }
  try {
    const { rows } = await pool.query(
      `SELECT nd.*, vt.ma_code, vt.ten_vai_tro, dv.ten_don_vi, dv.ma_ky_hieu
       FROM nguoi_dung nd
       JOIN vai_tro vt ON nd.ma_vai_tro = vt.ma_vai_tro
       JOIN don_vi dv  ON nd.ma_don_vi  = dv.ma_don_vi
       WHERE nd.ten_dang_nhap = $1`,
      [username.trim()]
    );
    const user = rows[0];
    if (!user) return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu' });
    if (user.trang_thai !== 'HOAT_DONG') {
      return res.status(403).json({ error: 'Tài khoản đã bị khóa, vui lòng liên hệ Quản trị hệ thống' });
    }
    if (!bcrypt.compareSync(password, user.mat_khau_bam)) {
      return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu' });
    }

    const token = signAccessToken(user);
    await appendAuditLog({
      userId: user.ma_nguoi_dung,
      userName: user.ho_ten,
      action: 'DANG_NHAP',
      target: user.ten_dang_nhap,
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
  } catch (err) {
    return res.status(500).json({ error: `Lỗi đăng nhập: ${err.message}` });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// POST /api/auth/change-password (F01 / UI-01)
router.post('/change-password', authenticate, async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Mật khẩu mới phải từ 6 ký tự trở lên' });
  }
  try {
    const { rows } = await pool.query('SELECT mat_khau_bam FROM nguoi_dung WHERE ma_nguoi_dung = $1', [req.user.id]);
    const user = rows[0];
    if (!user || !bcrypt.compareSync(oldPassword, user.mat_khau_bam)) {
      return res.status(400).json({ error: 'Mật khẩu hiện tại không chính xác' });
    }
    const newHash = bcrypt.hashSync(newPassword, 10);
    await pool.query('UPDATE nguoi_dung SET mat_khau_bam = $1 WHERE ma_nguoi_dung = $2', [newHash, req.user.id]);
    await appendAuditLog({
      userId: req.user.id,
      userName: req.user.fullName,
      action: 'DOI_MAT_KHAU',
      target: req.user.username,
      detail: 'Người dùng tự đổi mật khẩu',
      ip: req.ip,
    });
    return res.json({ ok: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
