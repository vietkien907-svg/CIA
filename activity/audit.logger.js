// Module Activity Log / Audit Trail độc lập (Chuỗi băm SHA-256 chống sửa xóa)
// Nhận `pool` (pg.Pool) qua dependency injection để không phụ thuộc ngược vào backend/
const crypto = require('crypto');

function computeHash(prevHash, userId, action, target, detail) {
  const payload = `${prevHash}|${userId || 0}|${action}|${target}|${detail || ''}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function createAuditLogger(pool) {
  async function appendAuditLog({ userId, userName, action, target, detail = '', ip = '' }) {
    const lastRes = await pool.query(
      'SELECT ma_bam_hien_tai FROM nhat_ky_he_thong ORDER BY ma_nhat_ky DESC LIMIT 1'
    );
    const prevHash = lastRes.rows[0]?.ma_bam_hien_tai || '0'.repeat(64);
    const currHash = computeHash(prevHash, userId, action, target, detail);

    await pool.query(
      `INSERT INTO nhat_ky_he_thong
        (ma_nguoi_dung, ten_nguoi_dung, thao_tac, doi_tuong, chi_tiet, dia_chi_ip, ma_bam_truoc, ma_bam_hien_tai)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [userId || null, userName || 'Hệ thống', action, target, detail, ip, prevHash, currHash]
    );
    return { prevHash, currHash };
  }

  async function verifyAuditChain() {
    const { rows } = await pool.query('SELECT * FROM nhat_ky_he_thong ORDER BY ma_nhat_ky ASC');
    let expectedPrev = '0'.repeat(64);
    for (const row of rows) {
      if (row.ma_bam_truoc !== expectedPrev) {
        return { valid: false, brokenId: row.ma_nhat_ky, reason: 'Mã băm liên kết trước không khớp' };
      }
      const recomputed = computeHash(
        row.ma_bam_truoc,
        row.ma_nguoi_dung,
        row.thao_tac,
        row.doi_tuong,
        row.chi_tiet
      );
      if (recomputed !== row.ma_bam_hien_tai) {
        return { valid: false, brokenId: row.ma_nhat_ky, reason: 'Nội dung bản ghi đã bị sửa đổi trái phép' };
      }
      expectedPrev = row.ma_bam_hien_tai;
    }
    return { valid: true, message: `Chuỗi băm niêm phong ${rows.length} dòng nhật ký toàn vẹn 100%.` };
  }

  return { appendAuditLog, verifyAuditChain, computeHash };
}

module.exports = { createAuditLogger, computeHash };
