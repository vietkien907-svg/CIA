-- ============================================================================
-- Pha 1: Du lieu khoi tao chuan Hoc vien KT&CN An ninh (T07)
-- 26 don vi, 10 vai tro, 11 tai khoan mau (MK: 123456), 16 xe, 4 lai xe
-- ============================================================================

-- 1. 26 DON VI
INSERT INTO don_vi (ma_ky_hieu, nhom, ten_don_vi, so_dien_thoai, ghi_chu) VALUES
  ('BGD',     'Lãnh đạo',                         'Ban Giám đốc Học viện', '0222.388.1000', 'Cấp lãnh đạo Học viện'),
  ('VP_HV',   'Văn phòng & Các Phòng chức năng',  'Văn phòng Học viện', '0222.388.1000', 'Văn phòng Học viện'),
  ('P1',      'Văn phòng & Các Phòng chức năng',  'Phòng 1 (Phòng Hành chính tổng hợp)', '0222.388.1001', 'Phòng chức năng'),
  ('P2',      'Văn phòng & Các Phòng chức năng',  'Phòng 2 (Phòng Chính trị)', '0222.388.1002', 'Phòng chức năng'),
  ('P3',      'Văn phòng & Các Phòng chức năng',  'Phòng 3 (Phòng Quản lý đào tạo)', '0222.388.1003', 'Phòng chức năng'),
  ('P4',      'Văn phòng & Các Phòng chức năng',  'Phòng 4 (Phòng Quản lý NCKH)', '0222.388.1004', 'Phòng chức năng'),
  ('P5',      'Văn phòng & Các Phòng chức năng',  'Phòng 5 (Phòng Quản lý học viên)', '0222.388.1005', 'Phòng chức năng'),
  ('P6',      'Văn phòng & Các Phòng chức năng',  'Phòng 6 (Phòng Khảo thí & ĐBCLĐT)', '0222.388.1006', 'Phòng chức năng'),
  ('P7',      'Văn phòng & Các Phòng chức năng',  'Phòng 7 (Phòng Hậu cần)', '0222.388.1007', 'Quản lý phương tiện & điều phối'),
  ('P8',      'Văn phòng & Các Phòng chức năng',  'Phòng 8 (Phòng Tài chính)', '0222.388.1008', 'Tài chính & kế toán'),
  ('KCNTT',   'Các Khoa giảng dạy (12 Khoa)',     'Khoa 1 (Khoa Công nghệ thông tin)', '0222.388.1012', 'Đơn vị giảng dạy'),
  ('PDTVT',   'Các Khoa giảng dạy (12 Khoa)',     'Khoa 2 (Khoa Điện tử Viễn thông)', '0222.388.1015', 'Đơn vị giảng dạy'),
  ('K3',      'Các Khoa giảng dạy (12 Khoa)',     'Khoa 3 (Khoa Kỹ thuật điện tử)', '0222.388.1033', 'Đơn vị giảng dạy'),
  ('K4',      'Các Khoa giảng dạy (12 Khoa)',     'Khoa 4 (Khoa An toàn thông tin)', '0222.388.1034', 'Đơn vị giảng dạy'),
  ('K5',      'Các Khoa giảng dạy (12 Khoa)',     'Khoa 5 (Khoa Kỹ thuật nghiệp vụ)', '0222.388.1035', 'Đơn vị giảng dạy'),
  ('K6',      'Các Khoa giảng dạy (12 Khoa)',     'Khoa 6 (Khoa Cơ yếu & Mật mã)', '0222.388.1036', 'Đơn vị giảng dạy'),
  ('K7',      'Các Khoa giảng dạy (12 Khoa)',     'Khoa 7 (Khoa Khoa học cơ bản)', '0222.388.1037', 'Đơn vị giảng dạy'),
  ('K8',      'Các Khoa giảng dạy (12 Khoa)',     'Khoa 8 (Khoa Lý luận chính trị)', '0222.388.1038', 'Đơn vị giảng dạy'),
  ('K9',      'Các Khoa giảng dạy (12 Khoa)',     'Khoa 9 (Khoa Pháp luật)', '0222.388.1039', 'Đơn vị giảng dạy'),
  ('K10',     'Các Khoa giảng dạy (12 Khoa)',     'Khoa 10 (Khoa Ngoại ngữ - Tin học)', '0222.388.1040', 'Đơn vị giảng dạy'),
  ('K11',     'Các Khoa giảng dạy (12 Khoa)',     'Khoa 11 (Khoa Quân sự - Võ thuật - TDTT)', '0222.388.1041', 'Đơn vị giảng dạy'),
  ('K12',     'Các Khoa giảng dạy (12 Khoa)',     'Khoa 12 (Khoa Tác chiến không gian mạng)', '0222.388.1042', 'Đơn vị giảng dạy'),
  ('TT_GDNN', 'Các Trung tâm (02 Trung tâm)',     'Trung tâm Giáo dục nghề nghiệp, đào tạo lái xe, ngoại ngữ, tin học', '0222.388.1051', 'Đơn vị sự nghiệp công lập'),
  ('TT_NCUD', 'Các Trung tâm (02 Trung tâm)',     'Trung tâm Nghiên cứu, ứng dụng khoa học kỹ thuật và chuyển giao công nghệ', '0222.388.1052', 'Đơn vị sự nghiệp công lập'),
  ('DOAN_TN', 'Tổ chức Chính trị - Xã hội',       'Đoàn Thanh niên Cộng sản Hồ Chí Minh', '0222.388.1062', 'Tổ chức CT-XH'),
  ('HOI_PN',  'Tổ chức Chính trị - Xã hội',       'Hội Phụ nữ Học viện', '0222.388.1063', 'Tổ chức CT-XH')
ON CONFLICT (ma_ky_hieu) DO NOTHING;

-- 2. 10 VAI TRO
INSERT INTO vai_tro (ma_code, ten_vai_tro, mo_ta) VALUES
  ('CAN_BO',       'Người đề nghị (Cán bộ đơn vị)',    'Lập, sửa, lưu nháp, hủy đề nghị xe của đơn vị mình'),
  ('LD_DON_VI',    'Lãnh đạo đơn vị',                  'Trưởng/Phó xác nhận phiếu của đơn vị mình trình Ban GĐ'),
  ('BAN_GIAM_DOC', 'Ban Giám đốc',                     'Ký duyệt chủ trương; xem tổng quan, GPS cấp phép & báo cáo'),
  ('PHONG_7',      'Đội xe · Phòng 7 (Điều phối)',     'Kiểm tra xe, điều phối chống trùng, xuất/nhập bãi, trình LĐ P7'),
  ('KE_TOAN_P7',   'Đội Kế toán · Phòng 7 (Hậu cần)',  'Quyết toán xăng/bảo dưỡng, cập nhật giá xăng, ước tính chi phí'),
  ('LD_PHONG_7',   'Lãnh đạo Phòng 7 (Hậu cần)',       'Ký ban hành Lệnh điều xe; xem tổng quan, GPS & báo cáo'),
  ('PHONG_8',      'Kế toán Phòng 8 (Tài chính)',      'Đối soát, quyết toán & thống kê chi phí'),
  ('LD_PHONG_8',   'Lãnh đạo Phòng 8 (Tài chính)',     'Duyệt phiếu Phòng 8 & đối soát tài chính'),
  ('LAI_XE',       'Lái xe',                           'Nhận lệnh, chạy chuyến, chế độ kỹ thuật, ODO, chụp hóa đơn xăng'),
  ('QUAN_TRI',     'Quản trị hệ thống',                'Tài khoản, đơn vị, cấp/thu hồi chứng chỉ IoT & Audit SHA-256')
ON CONFLICT (ma_code) DO NOTHING;

-- 3. 11 TAI KHOAN MAU (Mat khau: 123456 — bcrypt hash)
INSERT INTO nguoi_dung (ma_don_vi, ma_vai_tro, ho_ten, chuc_vu, so_dien_thoai, ten_dang_nhap, mat_khau_bam)
SELECT dv.ma_don_vi, vt.ma_vai_tro, v.ho_ten, v.chuc_vu, v.sdt, v.username,
       '$2a$08$3Y8iX3q2M8X3Y8iX3q2M8O7vJ3kM6lL9mQ2rT5uV8wX1yZ4aB7cDe'
FROM (VALUES
  ('KCNTT', 'CAN_BO',       'Tô Nguyên Vũ',              'Giảng viên Khoa CNTT',             '0912.111.001', 'canbo_cntt'),
  ('KCNTT', 'LD_DON_VI',    'Thượng tá Nguyễn Văn Hùng', 'Trưởng Khoa CNTT',                 '0912.111.002', 'ld_cntt'),
  ('P3',    'CAN_BO',       'Thiếu tá Lê Minh Đức',      'Cán bộ Phòng 3',                   '0912.303.001', 'canbo_p3'),
  ('P3',    'LD_DON_VI',    'Thượng tá Vũ Hoàng Long',   'Trưởng Phòng 3',                   '0912.303.002', 'ld_p3'),
  ('BGD',   'BAN_GIAM_DOC', 'Đại tá Trần Minh Quang',    'Phó Giám đốc Học viện',            '0912.111.003', 'bangiamdoc'),
  ('P7',    'PHONG_7',      'Trung tá Lê Quốc Bảo',      'Cán bộ Đội xe · Phòng 7',          '0912.111.004', 'doixe_p7'),
  ('P7',    'KE_TOAN_P7',   'Thiếu tá Nguyễn Thị Lan',   'Cán bộ Đội Kế toán · Phòng 7',     '0912.707.002', 'ketoan_p7'),
  ('P7',    'LD_PHONG_7',   'Thượng tá Hoàng Đình Tuấn', 'Trưởng Phòng 7 (Hậu cần)',         '0912.707.001', 'ld_p7'),
  ('P8',    'PHONG_8',      'Thiếu tá Nguyễn Thị Hồng',  'Kế toán Phòng 8 (Tài chính)',      '0912.808.001', 'ketoan_p8'),
  ('P7',    'LAI_XE',       'Nguyễn Văn Tài',            'Lái xe hạng D',                    '0912.111.005', 'laixe1'),
  ('P7',    'QUAN_TRI',     'Đỗ Hoài Nam',               'Quản trị hệ thống CNTT',           '0912.111.007', 'admin')
) AS v(dv_code, vt_code, ho_ten, chuc_vu, sdt, username)
JOIN don_vi dv  ON dv.ma_ky_hieu = v.dv_code
JOIN vai_tro vt ON vt.ma_code = v.vt_code
ON CONFLICT (ten_dang_nhap) DO NOTHING;

-- 4. 4 LAI XE
INSERT INTO lai_xe (ma_nguoi_dung, ho_ten, so_dien_thoai, hang_gplx, han_gplx, trang_thai)
VALUES
  ((SELECT ma_nguoi_dung FROM nguoi_dung WHERE ten_dang_nhap = 'laixe1'), 'Nguyễn Văn Tài', '0912.111.005', 'D', '2029-08-15', 'SAN_SANG'),
  (NULL, 'Phạm Đức Mạnh',  '0912.111.006', 'C',  '2028-11-20', 'SAN_SANG'),
  (NULL, 'Hoàng Văn Bình', '0912.111.008', 'B2', '2030-03-10', 'SAN_SANG'),
  (NULL, 'Vũ Đình Kiên',   '0912.111.009', 'E',  '2027-06-30', 'SAN_SANG')
ON CONFLICT DO NOTHING;

-- 5. 16 PHUONG TIEN (4x7 cho, 2x45, 3x29, 3xthung dac chung, 2xcuu thuong, 2x4 cho)
INSERT INTO phuong_tien (bien_kiem_soat, loai_xe, so_cho, loai_nhien_lieu, dinh_muc, so_km_hien_tai, ma_thiet_bi_iot, han_dang_kiem, trang_thai) VALUES
  ('80A-012.34', 'Toyota Fortuner (7 chỗ)',               7,  'Dầu Diesel',  8.5,  45210,  'ESP32-GPS-01', '2027-05-15', 'SAN_SANG'),
  ('80A-099.01', 'Toyota Innova (7 chỗ)',                 7,  'Xăng RON 95', 9.8,  53600,  'ESP32-GPS-02', '2027-01-15', 'BAO_DUONG'),
  ('80A-018.56', 'Mitsubishi Pajero Sport (7 chỗ)',       7,  'Dầu Diesel',  8.8,  39400,  'ESP32-GPS-03', '2027-08-10', 'SAN_SANG'),
  ('80A-021.79', 'Ford Everest (7 chỗ)',                  7,  'Dầu Diesel',  8.6,  24800,  'ESP32-GPS-04', '2027-11-20', 'SAN_SANG'),
  ('80A-088.45', 'Hyundai Universe (45 chỗ)',             45, 'Dầu Diesel',  26.0, 112500, 'ESP32-GPS-05', '2027-06-15', 'SAN_SANG'),
  ('80A-089.45', 'Thaco Bluesky (45 chỗ)',                45, 'Dầu Diesel',  25.5, 84300,  'ESP32-GPS-06', '2027-09-01', 'SAN_SANG'),
  ('80A-077.12', 'Hyundai County (29 chỗ)',               29, 'Dầu Diesel',  15.0, 91200,  'ESP32-GPS-07', '2027-07-01', 'SAN_SANG'),
  ('80A-078.29', 'Hyundai County (29 chỗ)',               29, 'Dầu Diesel',  15.2, 74500,  'ESP32-GPS-08', '2027-02-12', 'SAN_SANG'),
  ('80A-079.29', 'Thaco Meadow (29 chỗ)',                 29, 'Dầu Diesel',  15.5, 59300,  'ESP32-GPS-09', '2027-10-18', 'SAN_SANG'),
  ('80A-066.01', 'Xe thùng đặc chủng 01',                 6,  'Dầu Diesel',  14.5, 41200,  'ESP32-GPS-10', '2027-04-10', 'SAN_SANG'),
  ('80A-066.02', 'Xe thùng đặc chủng 02',                 6,  'Dầu Diesel',  14.5, 34600,  'ESP32-GPS-11', '2027-08-22', 'SAN_SANG'),
  ('80A-066.03', 'Xe thùng đặc chủng 03',                 6,  'Dầu Diesel',  14.8, 29100,  'ESP32-GPS-12', '2027-12-05', 'SAN_SANG'),
  ('80A-115.01', 'Xe cứu thương 01 (Ford Transit Y tế)',  5,  'Dầu Diesel',  11.5, 19800,  'ESP32-GPS-13', '2027-10-01', 'SAN_SANG'),
  ('80A-115.02', 'Xe cứu thương 02 (Hyundai Starex Y tế)',5,  'Dầu Diesel',  11.2, 14500,  'ESP32-GPS-14', '2027-11-15', 'SAN_SANG'),
  ('80A-025.68', 'Toyota Camry (4 chỗ)',                  4,  'Xăng RON 95', 9.2,  32180,  'ESP32-GPS-15', '2027-02-10', 'SAN_SANG'),
  ('80A-026.88', 'Toyota Altis (4 chỗ)',                  4,  'Xăng RON 95', 7.8,  27400,  'ESP32-GPS-16', '2027-09-25', 'SAN_SANG')
ON CONFLICT (bien_kiem_soat) DO NOTHING;

-- 6. CAU HINH GIA XANG PETROLIMEX VUNG 1 & QUY CHE
INSERT INTO cau_hinh_he_thong (khoa, gia_tri) VALUES
  ('fuel_prices', '{"petrol": 18630, "diesel": 22350, "source": "Petrolimex Vùng 1 (Kỳ 24/12/2026)"}'::jsonb),
  ('regulations', '{"fuelAlertPct": 15, "inspectionWarnDays": 30, "maxSpeedKmh": 80, "gpsIntervalSec": 5}'::jsonb)
ON CONFLICT (khoa) DO NOTHING;
