const express = require('express');
const { pool } = require('../../config/db');
const { authenticate, authorize } = require('../../../../auth-jwt/rbac.middleware');
const { appendAuditLog } = require('../../shared/audit.service');

const router = express.Router();

// GET /api/units — Danh muc 25 don vi T07
router.get('/units', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM don_vi ORDER BY ma_don_vi ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/vehicles — Danh sach 16 phuong tien (an device_key_hash)
router.get('/vehicles', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ma_xe, bien_kiem_soat, loai_xe, so_cho, loai_nhien_lieu, dinh_muc,
              so_km_hien_tai, ma_thiet_bi_iot, cert_status, han_dang_kiem, trang_thai, che_do_ky_thuat
       FROM phuong_tien ORDER BY ma_xe ASC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vehicles — Them phuong tien moi (Doi xe Phong 7 / Quan tri)
router.post('/vehicles', authenticate, authorize('PHONG_7', 'QUAN_TRI'), async (req, res) => {
  const { bienKiemSoat, loaiXe, soCho = 7, loaiNhienLieu = 'Dầu Diesel', dinhMuc = 9.5, maThietBiIoT, hanDangKiem } = req.body || {};
  if (!bienKiemSoat || !loaiXe) return res.status(400).json({ error: 'Thiếu biển kiểm soát hoặc loại xe' });
  try {
    const { rows } = await pool.query(
      `INSERT INTO phuong_tien (bien_kiem_soat, loai_xe, so_cho, loai_nhien_lieu, dinh_muc, ma_thiet_bi_iot, han_dang_kiem)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING ma_xe`,
      [bienKiemSoat.trim(), loaiXe.trim(), Number(soCho), loaiNhienLieu, Number(dinhMuc), maThietBiIoT || null, hanDangKiem || null]
    );
    await appendAuditLog({
      userId: req.user.id,
      userName: req.user.fullName,
      action: 'THEM_XE',
      target: bienKiemSoat.trim(),
      detail: loaiXe.trim(),
      ip: req.ip,
    });
    res.status(201).json({ ma_xe: rows[0].ma_xe });
  } catch (err) {
    res.status(400).json({ error: 'Biển kiểm soát hoặc mã thiết bị GPS đã tồn tại' });
  }
});

// PATCH /api/vehicles/:id/status — Doi trang thai SAN_SANG / BAO_DUONG (Doi xe P7)
router.patch('/vehicles/:id/status', authenticate, authorize('PHONG_7', 'LD_PHONG_7'), async (req, res) => {
  const id = Number(req.params.id);
  const { trangThai } = req.body || {};
  if (!['SAN_SANG', 'BAO_DUONG'].includes(trangThai)) {
    return res.status(400).json({ error: 'Trạng thái xe không hợp lệ' });
  }
  try {
    const { rows } = await pool.query(
      'UPDATE phuong_tien SET trang_thai = $1 WHERE ma_xe = $2 RETURNING bien_kiem_soat, trang_thai',
      [trangThai, id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Không tìm thấy phương tiện' });
    await appendAuditLog({
      userId: req.user.id,
      userName: req.user.fullName,
      action: 'CAP_NHAT_TRANG_THAI_XE',
      target: rows[0].bien_kiem_soat,
      detail: trangThai,
      ip: req.ip,
    });
    res.json({ ok: true, trang_thai: rows[0].trang_thai });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/vehicles/:id/tech-mode — Che do tac nghiep ky thuat (UC04)
router.post('/vehicles/:id/tech-mode', authenticate, authorize('LAI_XE', 'PHONG_7'), async (req, res) => {
  const id = Number(req.params.id);
  const { mode = null } = req.body || {};
  if (mode !== null && !['RUA_XE', 'DO_XANG', 'BAO_DUONG', 'DANG_KIEM'].includes(mode)) {
    return res.status(400).json({ error: 'Chế độ tác nghiệp kỹ thuật không hợp lệ' });
  }
  try {
    const { rows } = await pool.query(
      'UPDATE phuong_tien SET che_do_ky_thuat = $1 WHERE ma_xe = $2 RETURNING bien_kiem_soat, che_do_ky_thuat',
      [mode, id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Không tìm thấy phương tiện' });
    await appendAuditLog({
      userId: req.user.id,
      userName: req.user.fullName,
      action: mode ? 'BAT_CHE_DO_KY_THUAT' : 'TAT_CHE_DO_KY_THUAT',
      target: rows[0].bien_kiem_soat,
      detail: mode || 'Tắt chế độ kỹ thuật',
      ip: req.ip,
    });
    res.json({ ok: true, che_do_ky_thuat: rows[0].che_do_ky_thuat });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/drivers — Danh sach tai xe
router.get('/drivers', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM lai_xe ORDER BY ma_lai_xe ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
