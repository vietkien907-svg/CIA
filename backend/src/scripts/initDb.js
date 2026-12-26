require('dotenv').config();
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { hashDeviceKey } = require('../../../auth-jwt/device-auth.middleware');
const { appendAuditLog } = require('../shared/audit.service');

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('Thiếu DATABASE_URL trong backend/.env. Hãy copy backend/.env.example -> backend/.env và điền Supabase DATABASE_URL.');
    process.exit(1);
  }

  const sqlDir = path.join(__dirname, '..', '..', '..', 'database', 'supabase');
  const schemaSql = fs.readFileSync(path.join(sqlDir, '001_schema.sql'), 'utf8');
  const seedSql = fs.readFileSync(path.join(sqlDir, '002_seed_t07.sql'), 'utf8');

  console.log('[1/4] Đang tạo 12 bảng + extension btree_gist trên Supabase PostgreSQL...');
  await pool.query(schemaSql);

  console.log('[2/4] Đang nạp danh mục chuẩn T07 (25 đơn vị, 10 vai trò, 11 tài khoản, 16 xe)...');
  await pool.query(seedSql);

  console.log('[3/4] Đang cập nhật mật khẩu bcrypt thật (123456) và khóa thiết bị GPS (X-Device-Key)...');
  const realHash = bcrypt.hashSync('123456', 10);
  await pool.query('UPDATE nguoi_dung SET mat_khau_bam = $1', [realHash]);

  const { rows: vehicles } = await pool.query('SELECT ma_xe, ma_thiet_bi_iot FROM phuong_tien WHERE ma_thiet_bi_iot IS NOT NULL');
  for (const v of vehicles) {
    const devKey = `T07-KEY-${v.ma_thiet_bi_iot}`;
    await pool.query('UPDATE phuong_tien SET device_key_hash = $1 WHERE ma_xe = $2 AND device_key_hash IS NULL', [
      hashDeviceKey(devKey),
      v.ma_xe,
    ]);
  }

  console.log('[4/4] Đang kiểm tra bản ghi Genesis Audit SHA-256...');
  const { rows: auditRows } = await pool.query('SELECT COUNT(*)::int AS c FROM nhat_ky_he_thong');
  if (auditRows[0].c === 0) {
    await appendAuditLog({
      userId: null,
      userName: 'Hệ thống',
      action: 'KHOI_TAO_CSDL_SUPABASE',
      target: 'T07_FLEET_DB',
      detail: 'Khởi tạo 12 bảng PostgreSQL + 25 đơn vị + 16 xe + 11 tài khoản mẫu',
      ip: '127.0.0.1',
    });
  }

  console.log('HOAN TAT! CSDL Supabase da san sang.');
  await pool.end();
}

main().catch((err) => {
  console.error('Lỗi khởi tạo CSDL:', err);
  process.exit(1);
});
