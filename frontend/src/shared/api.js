// Standalone Frontend Mock API Engine (persisted in localStorage — no Backend required)
const DB_STORAGE_KEY = 'fleet_frontend_mock_db_v7';

export function getToken() {
  return localStorage.getItem('fleet_token');
}

export function setSession(token, user) {
  localStorage.setItem('fleet_token', token);
  localStorage.setItem('fleet_user', JSON.stringify(user));
}

export function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem('fleet_user') || 'null');
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem('fleet_token');
  localStorage.removeItem('fleet_user');
}

function nowLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function simpleHash(str) {
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const hex = (n) => (n >>> 0).toString(16).padStart(8, '0');
  return (hex(h1) + hex(h2) + hex(h1 ^ h2) + hex(h1 + h2)).repeat(2).slice(0, 64);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function createInitialDb() {
  const units = [
    { ma_don_vi: 1, ma_ky_hieu: 'BGD', nhom: 'Lãnh đạo', ten_don_vi: 'Ban Giám đốc Học viện', so_dien_thoai: '0222.388.1000', ghi_chu: 'Cấp lãnh đạo Học viện' },
    // Văn phòng & 08 Phòng chức năng
    { ma_don_vi: 23, ma_ky_hieu: 'VP_HV', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Văn phòng Học viện', so_dien_thoai: '0222.388.1000', ghi_chu: 'Văn phòng Học viện' },
    { ma_don_vi: 5, ma_ky_hieu: 'P1', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 1 (Phòng Hành chính tổng hợp)', so_dien_thoai: '0222.388.1001', ghi_chu: 'Phòng, đơn vị chức năng' },
    { ma_don_vi: 6, ma_ky_hieu: 'P2', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 2 (Phòng Chính trị)', so_dien_thoai: '0222.388.1002', ghi_chu: 'Phòng, đơn vị chức năng' },
    { ma_don_vi: 7, ma_ky_hieu: 'P3', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 3 (Phòng Quản lý đào tạo)', so_dien_thoai: '0222.388.1003', ghi_chu: 'Phòng, đơn vị chức năng' },
    { ma_don_vi: 8, ma_ky_hieu: 'P4', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 4 (Phòng Quản lý NCKH)', so_dien_thoai: '0222.388.1004', ghi_chu: 'Phòng, đơn vị chức năng' },
    { ma_don_vi: 9, ma_ky_hieu: 'P5', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 5 (Phòng Quản lý học viên)', so_dien_thoai: '0222.388.1005', ghi_chu: 'Phòng, đơn vị chức năng' },
    { ma_don_vi: 10, ma_ky_hieu: 'P6', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 6 (Phòng Khảo thí & ĐBCLĐT)', so_dien_thoai: '0222.388.1006', ghi_chu: 'Phòng, đơn vị chức năng' },
    { ma_don_vi: 2, ma_ky_hieu: 'P7', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 7 (Phòng Hậu cần)', so_dien_thoai: '0222.388.1007', ghi_chu: 'Quản lý phương tiện & điều phối' },
    { ma_don_vi: 11, ma_ky_hieu: 'P8', nhom: 'Văn phòng & Các Phòng chức năng', ten_don_vi: 'Phòng 8 (Phòng Tài chính)', so_dien_thoai: '0222.388.1008', ghi_chu: 'Phòng, đơn vị chức năng' },
    // 12 Khoa giảng dạy (Khoa 1 -> Khoa 12)
    { ma_don_vi: 3, ma_ky_hieu: 'KCNTT', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 1 (Khoa Công nghệ thông tin)', so_dien_thoai: '0222.388.1012', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 4, ma_ky_hieu: 'PDTVT', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 2 (Khoa Điện tử Viễn thông)', so_dien_thoai: '0222.388.1015', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 12, ma_ky_hieu: 'K3', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 3 (Khoa Kỹ thuật điện tử)', so_dien_thoai: '0222.388.1033', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 13, ma_ky_hieu: 'K4', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 4 (Khoa An toàn thông tin)', so_dien_thoai: '0222.388.1034', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 14, ma_ky_hieu: 'K5', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 5 (Khoa Kỹ thuật nghiệp vụ)', so_dien_thoai: '0222.388.1035', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 15, ma_ky_hieu: 'K6', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 6 (Khoa Cơ yếu & Mật mã)', so_dien_thoai: '0222.388.1036', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 16, ma_ky_hieu: 'K7', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 7 (Khoa Khoa học cơ bản)', so_dien_thoai: '0222.388.1037', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 17, ma_ky_hieu: 'K8', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 8 (Khoa Lý luận chính trị)', so_dien_thoai: '0222.388.1038', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 18, ma_ky_hieu: 'K9', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 9 (Khoa Pháp luật)', so_dien_thoai: '0222.388.1039', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 19, ma_ky_hieu: 'K10', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 10 (Khoa Ngoại ngữ - Tin học)', so_dien_thoai: '0222.388.1040', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 20, ma_ky_hieu: 'K11', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 11 (Khoa Quân sự - Võ thuật - TDTT)', so_dien_thoai: '0222.388.1041', ghi_chu: 'Đơn vị giảng dạy' },
    { ma_don_vi: 26, ma_ky_hieu: 'K12', nhom: 'Các Khoa giảng dạy (12 Khoa)', ten_don_vi: 'Khoa 12 (Khoa Tác chiến không gian mạng)', so_dien_thoai: '0222.388.1042', ghi_chu: 'Đơn vị giảng dạy' },
    // 02 Trung tâm
    { ma_don_vi: 21, ma_ky_hieu: 'TT_GDNN', nhom: 'Các Trung tâm (02 Trung tâm)', ten_don_vi: 'Trung tâm Giáo dục nghề nghiệp, đào tạo lái xe, ngoại ngữ, tin học', so_dien_thoai: '0222.388.1051', ghi_chu: 'Tổ chức KHCN, đơn vị sự nghiệp công lập' },
    { ma_don_vi: 22, ma_ky_hieu: 'TT_NCUD', nhom: 'Các Trung tâm (02 Trung tâm)', ten_don_vi: 'Trung tâm Nghiên cứu, ứng dụng khoa học kỹ thuật và chuyển giao công nghệ', so_dien_thoai: '0222.388.1052', ghi_chu: 'Tổ chức KHCN, đơn vị sự nghiệp công lập' },
    // Tổ chức Chính trị - Xã hội
    { ma_don_vi: 24, ma_ky_hieu: 'DOAN_TN', nhom: 'Tổ chức Chính trị - Xã hội', ten_don_vi: 'Đoàn Thanh niên Cộng sản Hồ Chí Minh', so_dien_thoai: '0222.388.1062', ghi_chu: 'Tổ chức Chính trị - Xã hội' },
    { ma_don_vi: 25, ma_ky_hieu: 'HOI_PN', nhom: 'Tổ chức Chính trị - Xã hội', ten_don_vi: 'Hội Phụ nữ Học viện', so_dien_thoai: '0222.388.1063', ghi_chu: 'Tổ chức Chính trị - Xã hội' },
  ];

  const roles = [
    { ma_vai_tro: 1, ma_code: 'CAN_BO', ten_vai_tro: 'Người đề nghị (Cán bộ đơn vị)' },
    { ma_vai_tro: 2, ma_code: 'LD_DON_VI', ten_vai_tro: 'Lãnh đạo đơn vị' },
    { ma_vai_tro: 3, ma_code: 'BAN_GIAM_DOC', ten_vai_tro: 'Ban Giám đốc' },
    { ma_vai_tro: 4, ma_code: 'PHONG_7', ten_vai_tro: 'Cán bộ Phòng 7 (Điều phối)' },
    { ma_vai_tro: 7, ma_code: 'LD_PHONG_7', ten_vai_tro: 'Lãnh đạo Phòng 7 (Ký ban hành)' },
    { ma_vai_tro: 5, ma_code: 'LAI_XE', ten_vai_tro: 'Lái xe' },
    { ma_vai_tro: 6, ma_code: 'QUAN_TRI', ten_vai_tro: 'Quản trị hệ thống' },
  ];

  const users = [
    { ma_nguoi_dung: 1, ma_don_vi: 3, ma_vai_tro: 1, ho_ten: 'Tô Nguyên Vũ', chuc_vu: 'Cán bộ Khoa CNTT', ten_dang_nhap: 'canbo', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 2, ma_don_vi: 3, ma_vai_tro: 2, ho_ten: 'Thượng tá Nguyễn Văn Hùng', chuc_vu: 'Trưởng khoa CNTT', ten_dang_nhap: 'lddonvi', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 3, ma_don_vi: 1, ma_vai_tro: 3, ho_ten: 'Đại tá Trần Minh Quang', chuc_vu: 'Phó Giám đốc Học viện', ten_dang_nhap: 'bangiamdoc', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 4, ma_don_vi: 2, ma_vai_tro: 4, ho_ten: 'Trung tá Lê Quốc Bảo', chuc_vu: 'Cán bộ Phòng 7 (Phụ trách phương tiện)', ten_dang_nhap: 'phong7', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 8, ma_don_vi: 2, ma_vai_tro: 7, ho_ten: 'Thượng tá Hoàng Đình Tuấn', chuc_vu: 'Trưởng Phòng 7 (Phòng Hậu cần)', ten_dang_nhap: 'ldphong7', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 5, ma_don_vi: 2, ma_vai_tro: 5, ho_ten: 'Nguyễn Văn Tài', chuc_vu: 'Lái xe hạng D (80A-012.34)', ten_dang_nhap: 'laixe1', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 6, ma_don_vi: 2, ma_vai_tro: 5, ho_ten: 'Phạm Đức Mạnh', chuc_vu: 'Lái xe hạng C (80A-018.56)', ten_dang_nhap: 'laixe2', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 9, ma_don_vi: 2, ma_vai_tro: 5, ho_ten: 'Hoàng Văn Bình', chuc_vu: 'Lái xe hạng B2 (80A-025.68)', ten_dang_nhap: 'laixe3', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 10, ma_don_vi: 2, ma_vai_tro: 5, ho_ten: 'Vũ Đình Kiên', chuc_vu: 'Lái xe hạng E (80A-077.12)', ten_dang_nhap: 'laixe4', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
    { ma_nguoi_dung: 7, ma_don_vi: 2, ma_vai_tro: 6, ho_ten: 'Đỗ Hoài Nam', chuc_vu: 'Quản trị hệ thống CNTT', ten_dang_nhap: 'admin', mat_khau: '123456', trang_thai: 'HOAT_DONG' },
  ];

  const drivers = [
    { ma_lai_xe: 1, ma_nguoi_dung: 5, ma_xe_phu_trach: 1, ho_ten: 'Nguyễn Văn Tài', so_dien_thoai: '0912.111.005', hang_gplx: 'D', han_gplx: '2029-08-15', trang_thai: 'SAN_SANG' },
    { ma_lai_xe: 2, ma_nguoi_dung: 6, ma_xe_phu_trach: 3, ho_ten: 'Phạm Đức Mạnh', so_dien_thoai: '0912.111.006', hang_gplx: 'C', han_gplx: '2028-11-20', trang_thai: 'SAN_SANG' },
    { ma_lai_xe: 3, ma_nguoi_dung: 9, ma_xe_phu_trach: 15, ho_ten: 'Hoàng Văn Bình', so_dien_thoai: '0912.111.008', hang_gplx: 'B2', han_gplx: '2030-03-10', trang_thai: 'SAN_SANG' },
    { ma_lai_xe: 4, ma_nguoi_dung: 10, ma_xe_phu_trach: 7, ho_ten: 'Vũ Đình Kiên', so_dien_thoai: '0912.111.009', hang_gplx: 'E', han_gplx: '2027-06-30', trang_thai: 'SAN_SANG' },
  ];

  // Đúng cơ cấu đội xe thực tế (16 xe): 4 xe 7 chỗ, 2 xe 45 chỗ, 3 xe 29 chỗ, 3 xe thùng, 2 cứu thương, 2 xe 4 chỗ
  const vehicles = [
    // 4 xe 7 chỗ
    { ma_xe: 1, bien_kiem_soat: '80A-012.34', loai_xe: 'Toyota Fortuner (7 chỗ)', so_cho: 7, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 8.5, so_km_hien_tai: 45210, ma_thiet_bi_iot: 'ESP32-GPS-01', han_dang_kiem: '2027-05-15', trang_thai: 'DANG_CHAY', che_do_ky_thuat: null },
    { ma_xe: 2, bien_kiem_soat: '80A-099.01', loai_xe: 'Toyota Innova (7 chỗ)', so_cho: 7, loai_nhien_lieu: 'Xăng RON 95', dinh_muc: 9.8, so_km_hien_tai: 53600, ma_thiet_bi_iot: 'ESP32-GPS-02', han_dang_kiem: '2027-01-15', trang_thai: 'BAO_DUONG', che_do_ky_thuat: null },
    { ma_xe: 3, bien_kiem_soat: '80A-018.56', loai_xe: 'Mitsubishi Pajero Sport (7 chỗ)', so_cho: 7, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 8.8, so_km_hien_tai: 39400, ma_thiet_bi_iot: 'ESP32-GPS-03', han_dang_kiem: '2027-08-10', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 4, bien_kiem_soat: '80A-021.79', loai_xe: 'Ford Everest (7 chỗ)', so_cho: 7, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 8.6, so_km_hien_tai: 24800, ma_thiet_bi_iot: 'ESP32-GPS-04', han_dang_kiem: '2027-11-20', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    // 2 xe 45 chỗ
    { ma_xe: 5, bien_kiem_soat: '80A-088.45', loai_xe: 'Hyundai Universe (45 chỗ)', so_cho: 45, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 26.0, so_km_hien_tai: 112500, ma_thiet_bi_iot: 'ESP32-GPS-05', han_dang_kiem: '2027-06-15', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 6, bien_kiem_soat: '80A-089.45', loai_xe: 'Thaco Bluesky (45 chỗ)', so_cho: 45, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 25.5, so_km_hien_tai: 84300, ma_thiet_bi_iot: 'ESP32-GPS-06', han_dang_kiem: '2027-09-01', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    // 3 xe 29 chỗ
    { ma_xe: 7, bien_kiem_soat: '80A-077.12', loai_xe: 'Hyundai County (29 chỗ)', so_cho: 29, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 15.0, so_km_hien_tai: 91200, ma_thiet_bi_iot: 'ESP32-GPS-07', han_dang_kiem: '2027-07-01', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 8, bien_kiem_soat: '80A-078.29', loai_xe: 'Hyundai County (29 chỗ)', so_cho: 29, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 15.2, so_km_hien_tai: 74500, ma_thiet_bi_iot: 'ESP32-GPS-08', han_dang_kiem: '2027-02-12', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 9, bien_kiem_soat: '80A-079.29', loai_xe: 'Thaco Meadow (29 chỗ)', so_cho: 29, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 15.5, so_km_hien_tai: 59300, ma_thiet_bi_iot: 'ESP32-GPS-09', han_dang_kiem: '2027-10-18', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    // 3 xe thùng đặc chủng
    { ma_xe: 10, bien_kiem_soat: '80A-066.01', loai_xe: 'Xe thùng đặc chủng 01', so_cho: 6, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 14.5, so_km_hien_tai: 41200, ma_thiet_bi_iot: 'ESP32-GPS-10', han_dang_kiem: '2027-04-10', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 11, bien_kiem_soat: '80A-066.02', loai_xe: 'Xe thùng đặc chủng 02', so_cho: 6, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 14.5, so_km_hien_tai: 34600, ma_thiet_bi_iot: 'ESP32-GPS-11', han_dang_kiem: '2027-08-22', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 12, bien_kiem_soat: '80A-066.03', loai_xe: 'Xe thùng đặc chủng 03', so_cho: 6, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 14.8, so_km_hien_tai: 29100, ma_thiet_bi_iot: 'ESP32-GPS-12', han_dang_kiem: '2027-12-05', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    // 2 xe cứu thương
    { ma_xe: 13, bien_kiem_soat: '80A-115.01', loai_xe: 'Xe cứu thương 01 (Ford Transit Y tế)', so_cho: 5, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 11.5, so_km_hien_tai: 19800, ma_thiet_bi_iot: 'ESP32-GPS-13', han_dang_kiem: '2027-10-01', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 14, bien_kiem_soat: '80A-115.02', loai_xe: 'Xe cứu thương 02 (Hyundai Starex Y tế)', so_cho: 5, loai_nhien_lieu: 'Dầu Diesel', dinh_muc: 11.2, so_km_hien_tai: 14500, ma_thiet_bi_iot: 'ESP32-GPS-14', han_dang_kiem: '2027-11-15', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    // 2 xe 4 chỗ
    { ma_xe: 15, bien_kiem_soat: '80A-025.68', loai_xe: 'Toyota Camry (4 chỗ)', so_cho: 4, loai_nhien_lieu: 'Xăng RON 95', dinh_muc: 9.2, so_km_hien_tai: 32180, ma_thiet_bi_iot: 'ESP32-GPS-15', han_dang_kiem: '2027-02-10', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
    { ma_xe: 16, bien_kiem_soat: '80A-026.88', loai_xe: 'Toyota Altis (4 chỗ)', so_cho: 4, loai_nhien_lieu: 'Xăng RON 95', dinh_muc: 7.8, so_km_hien_tai: 27400, ma_thiet_bi_iot: 'ESP32-GPS-16', han_dang_kiem: '2027-09-25', trang_thai: 'SAN_SANG', che_do_ky_thuat: null },
  ];

  const requests = [
    { ma_phieu: 1, so_phieu: 'DX-2026-001', ma_don_vi: 3, ma_nguoi_de_nghi: 1, so_dien_thoai_lien_he: '0912.111.001', noi_dung_cong_tac: 'Họp giao ban chuyên môn tại Cục CNTT - Bộ Công an', so_xe: 1, so_cho: 7, so_nguoi: 4, tg_di_du_kien: '2026-12-26 07:30', tg_ve_du_kien: '2026-12-26 12:00', lo_trinh_di: 'Học viện (Bắc Ninh) -> 47 Phạm Văn Đồng, Hà Nội', lo_trinh_ve: '47 Phạm Văn Đồng -> Học viện (Bắc Ninh)', trang_thai: 'DANG_THUC_HIEN', ly_do_tu_choi: null },
    { ma_phieu: 2, so_phieu: 'DX-2026-002', ma_don_vi: 3, ma_nguoi_de_nghi: 1, so_dien_thoai_lien_he: '0912.111.001', noi_dung_cong_tac: 'Khảo sát thực tế hạ tầng mạng tại Công an tỉnh Hải Dương', so_xe: 1, so_cho: 7, so_nguoi: 5, tg_di_du_kien: '2026-12-26 13:30', tg_ve_du_kien: '2026-12-26 17:30', lo_trinh_di: 'Học viện (Bắc Ninh) -> TP Hải Dương', lo_trinh_ve: 'TP Hải Dương -> Học viện (Bắc Ninh)', trang_thai: 'DA_DUYET_CHO_XEP', ly_do_tu_choi: null },
    { ma_phieu: 3, so_phieu: 'DX-2026-003', ma_don_vi: 3, ma_nguoi_de_nghi: 1, so_dien_thoai_lien_he: '0912.111.001', noi_dung_cong_tac: 'Đưa đoàn giảng viên dự hội thảo khoa học tại ĐH Bách khoa HN', so_xe: 1, so_cho: 16, so_nguoi: 12, tg_di_du_kien: '2026-12-27 07:00', tg_ve_du_kien: '2026-12-27 16:30', lo_trinh_di: 'Học viện -> Số 1 Đại Cồ Việt, Hà Nội', lo_trinh_ve: 'Số 1 Đại Cồ Việt -> Học viện', trang_thai: 'CHO_BAN_GIAM_DOC', ly_do_tu_choi: null },
    { ma_phieu: 4, so_phieu: 'DX-2026-004', ma_don_vi: 3, ma_nguoi_de_nghi: 1, so_dien_thoai_lien_he: '0912.111.001', noi_dung_cong_tac: 'Làm việc với đối tác cung cấp thiết bị thực hành IoT', so_xe: 1, so_cho: 4, so_nguoi: 3, tg_di_du_kien: '2026-12-28 08:00', tg_ve_du_kien: '2026-12-28 11:30', lo_trinh_di: 'Học viện -> Khu CNC Hòa Lạc', lo_trinh_ve: 'Hòa Lạc -> Học viện', trang_thai: 'CHO_LD_DON_VI', ly_do_tu_choi: null },
  ];

  const assignments = [
    { ma_lenh: 1, so_lenh: 'LDX-2026-001', ma_phieu: 1, ma_xe: 1, ma_lai_xe: 1, khung_gio_bat_dau: '2026-12-26 07:30', khung_gio_ket_thuc: '2026-12-26 12:30', odo_dau: 45210, odo_cuoi: null, tong_km_gps: 18.4, km_hn: 0, km_v1: 0, km_v2: 0, km_v3: 0, trang_thai: 'DANG_THUC_HIEN', da_nhan_thong_bao: 1 },
  ];

  const approvals = [
    { ma_phe_duyet: 1, ma_phieu: 1, ma_lenh: null, ma_nguoi_duyet: 2, cap_duyet: 'LD_DON_VI', ket_qua: 'DONG_Y', y_kien: 'Nhất trí, kính trình Ban Giám đốc', thoi_gian: '2026-12-25 14:10:00' },
    { ma_phe_duyet: 2, ma_phieu: 1, ma_lenh: null, ma_nguoi_duyet: 3, cap_duyet: 'BAN_GIAM_DOC', ket_qua: 'DONG_Y', y_kien: 'Đồng ý chủ trương, chuyển Phòng 7 điều xe', thoi_gian: '2026-12-25 15:00:00' },
    { ma_phe_duyet: 3, ma_phieu: 1, ma_lenh: 1, ma_nguoi_duyet: 4, cap_duyet: 'PHONG_7', ket_qua: 'TRINH_LD_P7', y_kien: 'Đã xếp xe 80A-012.34 & lái xe Nguyễn Văn Tài, kính trình LĐ Phòng 7', thoi_gian: '2026-12-25 16:05:00' },
    { ma_phe_duyet: 7, ma_phieu: 1, ma_lenh: 1, ma_nguoi_duyet: 8, cap_duyet: 'LD_PHONG_7', ket_qua: 'BAN_HANH', y_kien: 'Nhất trí phương án xếp xe, ký ban hành Lệnh LDX-2026-001', thoi_gian: '2026-12-25 16:20:00' },
    { ma_phe_duyet: 4, ma_phieu: 2, ma_lenh: null, ma_nguoi_duyet: 2, cap_duyet: 'LD_DON_VI', ket_qua: 'DONG_Y', y_kien: 'Đề nghị đúng kế hoạch', thoi_gian: '2026-12-25 16:30:00' },
    { ma_phe_duyet: 5, ma_phieu: 2, ma_lenh: null, ma_nguoi_duyet: 3, cap_duyet: 'BAN_GIAM_DOC', ket_qua: 'DONG_Y', y_kien: 'Duyệt, Phòng 7 bố trí xe 7 chỗ', thoi_gian: '2026-12-25 17:00:00' },
    { ma_phe_duyet: 6, ma_phieu: 3, ma_lenh: null, ma_nguoi_duyet: 2, cap_duyet: 'LD_DON_VI', ket_qua: 'DONG_Y', y_kien: 'Kính trình Ban Giám đốc xem xét', thoi_gian: '2026-12-26 08:15:00' },
  ];

  const fuel = [
    { ma_cap: 1, ma_xe: 1, ngay_do: '2026-12-20', so_lit: 42.0, thanh_tien: 882000, odo_luc_do: 44950, dinh_muc_du_kien: 40.5, chenh_lech_pct: 3.7, ghi_chu: 'Đổ đầy bình tại cây xăng Petrolimex Bắc Ninh' },
    { ma_cap: 2, ma_xe: 15, ngay_do: '2026-12-22', so_lit: 52.0, thanh_tien: 1196000, odo_luc_do: 32180, dinh_muc_du_kien: 41.0, chenh_lech_pct: 26.8, ghi_chu: 'Phát hiện hao hụt vượt 15% so với định mức km GPS' },
  ];

  const maintenance = [
    { ma_bao_duong: 1, ma_xe: 1, loai_hang_muc: 'Bảo dưỡng định kỳ', ngay_lam: '2026-11-15', noi_dung: 'Thay dầu máy, lọc dầu, kiểm tra phanh mốc 45.000 km', chi_phi: 2450000, han_lan_toi: '2027-02-15' },
    { ma_bao_duong: 2, ma_xe: 2, loai_hang_muc: 'Sửa chữa', ngay_lam: '2026-12-24', noi_dung: 'Thay má phanh trước & căn chỉnh độ chụm', chi_phi: 3100000, han_lan_toi: '2027-03-24' },
  ];

  const prev = '0'.repeat(64);
  const audit = [
    {
      ma_nhat_ky: 1,
      ma_nguoi_dung: 7,
      ten_nguoi_dung: 'Đỗ Hoài Nam',
      thao_tac: 'KHOI_TAO_HE_THONG',
      doi_tuong: 'HE_THONG',
      chi_tiet: 'Khởi tạo dữ liệu giao diện mẫu (Frontend-only)',
      thoi_gian: '2026-12-26 08:00:00',
      ma_bam_truoc: prev,
      ma_bam_hien_tai: simpleHash(`${prev}|7|KHOI_TAO_HE_THONG|HE_THONG`),
    },
  ];

  const gpsPoints = [
    { ma_lenh: 1, lat: 21.1782, lon: 106.0710, speed: 12, acc: 1, harshBrake: 0 },
    { ma_lenh: 1, lat: 21.1710, lon: 106.0480, speed: 46, acc: 1, harshBrake: 0 },
    { ma_lenh: 1, lat: 21.1520, lon: 106.0120, speed: 62, acc: 1, harshBrake: 0 },
    { ma_lenh: 1, lat: 21.1240, lon: 105.9650, speed: 58, acc: 1, harshBrake: 0 },
    { ma_lenh: 1, lat: 21.0950, lon: 105.9210, speed: 54, acc: 1, harshBrake: 0 },
  ];

  return { units, roles, users, drivers, vehicles, requests, assignments, approvals, fuel, maintenance, gpsPoints, audit };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      // Tự động bổ sung Khoa 12 (Khoa Tác chiến không gian mạng) cho các trình duyệt đã lưu cache cũ
      if (Array.isArray(db.units)) {
        let migrated = false;
        db.units.forEach((u) => {
          if (u.nhom === 'Các Khoa giảng dạy (11 Khoa)') {
            u.nhom = 'Các Khoa giảng dạy (12 Khoa)';
            migrated = true;
          }
        });
        if (!db.units.some((u) => u.ma_ky_hieu === 'K12')) {
          db.units.push({
            ma_don_vi: 26,
            ma_ky_hieu: 'K12',
            nhom: 'Các Khoa giảng dạy (12 Khoa)',
            ten_don_vi: 'Khoa 12 (Khoa Tác chiến không gian mạng)',
            so_dien_thoai: '0222.388.1042',
            ghi_chu: 'Đơn vị giảng dạy',
          });
          migrated = true;
        }
        if (migrated) saveDb(db);
      }
      return db;
    }
  } catch {
    // ignore
  }
  const init = createInitialDb();
  saveDb(init);
  return init;
}

function saveDb(db) {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore
  }
}

function pushAudit(db, user, action, target, detail) {
  const last = db.audit[db.audit.length - 1];
  const prev = last ? last.ma_bam_hien_tai : '0'.repeat(64);
  const id = (last?.ma_nhat_ky || 0) + 1;
  db.audit.push({
    ma_nhat_ky: id,
    ma_nguoi_dung: user?.id || null,
    ten_nguoi_dung: user?.fullName || 'Hệ thống',
    thao_tac: action,
    doi_tuong: target,
    chi_tiet: detail || '',
    thoi_gian: nowLocal(),
    ma_bam_truoc: prev,
    ma_bam_hien_tai: simpleHash(`${prev}|${user?.id || 0}|${action}|${target}|${detail || ''}`),
  });
}

const UNIT_STAFF_PRESETS = {
  KCNTT: [
    { ho_ten: 'Tô Nguyên Vũ', chuc_vu: 'Giảng viên', so_dien_thoai: '0912.111.001' },
    { ho_ten: 'Thượng tá Nguyễn Văn Hùng', chuc_vu: 'Trưởng khoa', so_dien_thoai: '0912.111.002' },
    { ho_ten: 'Trung tá Trần Thị Mai Anh', chuc_vu: 'Phó Trưởng khoa', so_dien_thoai: '0912.111.011' },
    { ho_ten: 'Thiếu tá Lê Minh Đức', chuc_vu: 'Giảng viên chính', so_dien_thoai: '0912.111.012' },
    { ho_ten: 'Đại úy Phạm Quốc Khánh', chuc_vu: 'Giảng viên', so_dien_thoai: '0912.111.013' },
  ],
  PDTVT: [
    { ho_ten: 'Thượng tá Vũ Hoàng Long', chuc_vu: 'Trưởng khoa', so_dien_thoai: '0912.222.001' },
    { ho_ten: 'Trung tá Nguyễn Thu Hà', chuc_vu: 'Phó Trưởng khoa', so_dien_thoai: '0912.222.002' },
    { ho_ten: 'Thiếu tá Đặng Tiến Dũng', chuc_vu: 'Giảng viên', so_dien_thoai: '0912.222.003' },
    { ho_ten: 'Đại úy Bùi Văn Nam', chuc_vu: 'Giảng viên', so_dien_thoai: '0912.222.004' },
  ],
  P7: [
    { ho_ten: 'Trung tá Lê Quốc Bảo', chuc_vu: 'Phó Trưởng phòng', so_dien_thoai: '0912.111.004' },
    { ho_ten: 'Thượng tá Hoàng Đình Tuấn', chuc_vu: 'Trưởng phòng', so_dien_thoai: '0912.707.001' },
    { ho_ten: 'Thiếu tá Nguyễn Thị Lan', chuc_vu: 'Cán bộ hậu cần', so_dien_thoai: '0912.707.002' },
  ],
  DOAN_TN: [
    { ho_ten: 'Đại úy Nguyễn Minh Quân', chuc_vu: 'Bí thư Đoàn TN', so_dien_thoai: '0912.888.001' },
    { ho_ten: 'Thượng úy Trần Phương Thảo', chuc_vu: 'Phó Bí thư Đoàn TN', so_dien_thoai: '0912.888.002' },
    { ho_ten: 'Trung úy Lê Hoàng Anh', chuc_vu: 'Ủy viên BCH', so_dien_thoai: '0912.888.003' },
  ],
};

function getUnitStaff(db, unit) {
  const fromUsers = db.users
    .filter((u) => u.ma_don_vi === unit.ma_don_vi && u.trang_thai === 'HOAT_DONG')
    .map((u) => ({ ho_ten: u.ho_ten, chuc_vu: u.chuc_vu || 'Cán bộ', so_dien_thoai: u.so_dien_thoai || '0912.100.000' }));

  let preset = UNIT_STAFF_PRESETS[unit.ma_ky_hieu];
  if (!preset) {
    const codeNum = String(unit.ma_don_vi).padStart(2, '0');
    const isKhoa = unit.ten_don_vi.startsWith('Khoa');
    const isTT = unit.ten_don_vi.startsWith('Trung tâm');
    const roleMember = isKhoa ? 'Giảng viên' : isTT ? 'Chuyên viên' : 'Cán bộ';
    const shortTag = unit.ma_ky_hieu;
    preset = [
      { ho_ten: `Nguyễn Văn An (${shortTag})`, chuc_vu: roleMember, so_dien_thoai: `0912.${codeNum}1.001` },
      { ho_ten: `Trần Thị Bình (${shortTag})`, chuc_vu: roleMember, so_dien_thoai: `0912.${codeNum}1.002` },
      { ho_ten: `Lê Minh Cường (${shortTag})`, chuc_vu: roleMember, so_dien_thoai: `0912.${codeNum}1.003` },
      { ho_ten: `Phạm Thị Dung (${shortTag})`, chuc_vu: roleMember, so_dien_thoai: `0912.${codeNum}1.004` },
    ];
  }

  const seen = new Set();
  const merged = [];
  for (const item of [...fromUsers, ...preset]) {
    const key = item.ho_ten.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(item);
    }
  }
  return merged;
}

function getUnitLeaderLabel(unit) {
  const name = unit?.ten_don_vi || 'Đơn vị';
  if (name.startsWith('Văn phòng')) return `Chánh / Phó Chánh ${name}`;
  if (name.startsWith('Phòng')) return `Trưởng / Phó ${name}`;
  if (name.startsWith('Khoa')) return `Trưởng / Phó ${name}`;
  if (name.startsWith('Trung tâm')) return `Giám đốc / Phó GĐ ${name}`;
  if (name.startsWith('Đoàn')) return 'Bí thư / Phó Bí thư Đoàn Thanh niên';
  if (name.startsWith('Hội')) return 'Chủ tịch / Phó Chủ tịch Hội Phụ nữ';
  return `Lãnh đạo ${name} (Trưởng / Phó)`;
}

function enrichRequest(db, r) {
  const unit = db.units.find((u) => u.ma_don_vi === r.ma_don_vi);
  const author = db.users.find((u) => u.ma_nguoi_dung === r.ma_nguoi_de_nghi);
  const defaultLeader = getUnitLeaderLabel(unit);
  const approvals = db.approvals
    .filter((a) => a.ma_phieu === r.ma_phieu)
    .map((a) => ({
      ...a,
      nguoi_duyet: db.users.find((u) => u.ma_nguoi_dung === a.ma_nguoi_duyet)?.ho_ten || 'Người duyệt',
    }));
  const orders = db.assignments
    .filter((o) => o.ma_phieu === r.ma_phieu)
    .map((o) => {
      const v = db.vehicles.find((x) => x.ma_xe === o.ma_xe);
      const d = db.drivers.find((x) => x.ma_lai_xe === o.ma_lai_xe);
      return {
        ...o,
        bien_kiem_soat: v?.bien_kiem_soat || '',
        loai_xe: v?.loai_xe || '',
        loai_nhien_lieu: v?.loai_nhien_lieu || '',
        dinh_muc: v?.dinh_muc ?? null,
        ten_lai_xe: d?.ho_ten || '',
        sdt_lai_xe: d?.so_dien_thoai || '',
      };
    });
  return {
    ...r,
    ten_don_vi: unit?.ten_don_vi || '',
    nguoi_de_nghi: r.ten_nguoi_de_nghi || author?.ho_ten || '',
    lanh_dao_tiep_nhan: r.lanh_dao_tiep_nhan || defaultLeader,
    approvals,
    orders,
  };
}

function enrichAssignment(db, o) {
  const req = db.requests.find((r) => r.ma_phieu === o.ma_phieu);
  const unit = req ? db.units.find((u) => u.ma_don_vi === req.ma_don_vi) : null;
  const author = req ? db.users.find((u) => u.ma_nguoi_dung === req.ma_nguoi_de_nghi) : null;
  const approvals = req
    ? db.approvals
        .filter((a) => a.ma_phieu === req.ma_phieu)
        .map((a) => ({
          ...a,
          nguoi_duyet: db.users.find((u) => u.ma_nguoi_dung === a.ma_nguoi_duyet)?.ho_ten || 'Người duyệt',
        }))
    : [];
  const v = db.vehicles.find((x) => x.ma_xe === o.ma_xe);
  const d = db.drivers.find((x) => x.ma_lai_xe === o.ma_lai_xe);
  return {
    ...o,
    so_phieu: req?.so_phieu || '',
    nguoi_de_nghi: req?.ten_nguoi_de_nghi || author?.ho_ten || '',
    so_dien_thoai_lien_he: req?.so_dien_thoai_lien_he || '',
    so_xe: req?.so_xe ?? 1,
    so_cho: req?.so_cho ?? v?.so_cho ?? 7,
    so_nguoi: req?.so_nguoi ?? 1,
    tg_di_du_kien: req?.tg_di_du_kien || o.khung_gio_bat_dau,
    tg_ve_du_kien: req?.tg_ve_du_kien || o.khung_gio_ket_thuc,
    noi_dung_cong_tac: req?.noi_dung_cong_tac || '',
    lo_trinh_di: req?.lo_trinh_di || '',
    lo_trinh_ve: req?.lo_trinh_ve || '',
    ten_don_vi: unit?.ten_don_vi || '',
    bien_kiem_soat: v?.bien_kiem_soat || '',
    loai_xe: v?.loai_xe || '',
    loai_nhien_lieu: v?.loai_nhien_lieu || '',
    ma_thiet_bi_iot: v?.ma_thiet_bi_iot || '',
    dinh_muc: v?.dinh_muc ?? null,
    ten_lai_xe: d?.ho_ten || '',
    sdt_lai_xe: d?.so_dien_thoai || '',
    approvals,
  };
}

function add30Min(dtStr) {
  const d = new Date(String(dtStr).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return dtStr;
  d.setMinutes(d.getMinutes() + 30);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export async function apiFetch(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const [cleanPath, queryStr] = path.split('?');
  const query = new URLSearchParams(queryStr || '');
  const db = loadDb();
  const currentUser = getSavedUser();

  // UNITS (public for login unit selector & request form)
  if (cleanPath === '/units' && method === 'GET') {
    return db.units.map((u) => ({
      ...u,
      lanh_dao_label: getUnitLeaderLabel(u),
      staff: getUnitStaff(db, u),
    }));
  }

  // RESOLVE LICENSE PLATE -> DRIVER (Đăng nhập bằng quét biển số xe cho Lái xe)
  if (cleanPath === '/auth/resolve-plate' && method === 'POST') {
    const rawPlate = String(body.plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!rawPlate) throw new Error('Không nhận diện được biển kiểm soát hợp lệ');
    const vehicle = db.vehicles.find(
      (v) => v.bien_kiem_soat.toUpperCase().replace(/[^A-Z0-9]/g, '') === rawPlate
    );
    if (!vehicle) {
      throw new Error(`Không tìm thấy phương tiện mang biển số ${body.plate} trong danh mục Học viện T07`);
    }
    // Ưu tiên lái xe đang được phân công Lệnh hiệu lực trên xe này; nếu chưa có lệnh -> lấy lái xe phụ trách chính
    const activeOrder = db.assignments.find(
      (a) => a.ma_xe === vehicle.ma_xe && ['DANG_THUC_HIEN', 'DA_BAN_HANH'].includes(a.trang_thai)
    );
    const driver = activeOrder
      ? db.drivers.find((d) => d.ma_lai_xe === activeOrder.ma_lai_xe)
      : db.drivers.find((d) => d.ma_xe_phu_trach === vehicle.ma_xe);
    if (!driver || !driver.ma_nguoi_dung) {
      throw new Error(
        `Xe ${vehicle.bien_kiem_soat} (${vehicle.loai_xe}) hiện chưa gán tài khoản lái xe phụ trách — vui lòng liên hệ Đội xe Phòng 7`
      );
    }
    const account = db.users.find(
      (u) => u.ma_nguoi_dung === driver.ma_nguoi_dung && u.ma_vai_tro === 5 && u.trang_thai === 'HOAT_DONG'
    );
    if (!account) {
      throw new Error(`Tài khoản lái xe của biển số ${vehicle.bien_kiem_soat} không hợp lệ hoặc đang bị khóa`);
    }
    return {
      username: account.ten_dang_nhap,
      driverName: driver.ho_ten,
      licenseClass: driver.hang_gplx,
      vehicle: {
        ma_xe: vehicle.ma_xe,
        bien_kiem_soat: vehicle.bien_kiem_soat,
        loai_xe: vehicle.loai_xe,
        ma_thiet_bi_iot: vehicle.ma_thiet_bi_iot,
      },
      activeOrder: activeOrder
        ? { so_lenh: activeOrder.so_lenh, trang_thai: activeOrder.trang_thai }
        : null,
      matchSource: activeOrder ? 'LENH_DIEU_XE' : 'XE_PHU_TRACH',
    };
  }

  // AUTH — Tự động phân quyền Cán bộ Phòng 7 / Lãnh đạo Phòng 7 + Chống Brute-Force khóa tạm 15 phút sau 5 lần sai
  if (cleanPath === '/auth/login' && method === 'POST') {
    const cleanUsername = String(body.username || '').trim().toLowerCase();
    db.loginAttempts = db.loginAttempts || {};
    const rec = db.loginAttempts[cleanUsername] || { count: 0, lockedUntil: 0 };
    if (rec.lockedUntil && rec.lockedUntil > Date.now()) {
      const mins = Math.ceil((rec.lockedUntil - Date.now()) / 60000);
      throw new Error(`Tài khoản đang tạm khóa do nhập sai nhiều lần. Vui lòng thử lại sau ${mins} phút.`);
    }

    const u = db.users.find((x) => x.ten_dang_nhap === body.username && x.trang_thai === 'HOAT_DONG');
    if (!u || u.mat_khau !== body.password) {
      rec.count = (rec.count || 0) + 1;
      if (rec.count >= 5) {
        rec.lockedUntil = Date.now() + 15 * 60 * 1000;
        db.loginAttempts[cleanUsername] = rec;
        pushAudit(
          db,
          { id: u?.ma_nguoi_dung || 0, fullName: u?.ho_ten || cleanUsername },
          'CANH_BAO_BRUTE_FORCE',
          cleanUsername,
          'Khóa tạm thời 15 phút sau 5 lần nhập sai mật khẩu liên tiếp'
        );
        saveDb(db);
        throw new Error('Nhập sai quá 5 lần liên tiếp. Tài khoản tạm khóa 15 phút và đã ghi nhật ký cảnh báo!');
      }
      db.loginAttempts[cleanUsername] = rec;
      saveDb(db);
      throw new Error(`Sai tên đăng nhập hoặc mật khẩu (còn ${5 - rec.count} lần thử trước khi khóa tạm)`);
    }
    delete db.loginAttempts[cleanUsername];
    const baseRole = db.roles.find((r) => r.ma_vai_tro === u.ma_vai_tro);
    const selectedUnitId =
      ['CAN_BO', 'LD_DON_VI'].includes(baseRole.ma_code) && body.unitId ? Number(body.unitId) : u.ma_don_vi;
    const unit = db.units.find((d) => d.ma_don_vi === selectedUnitId) || db.units.find((d) => d.ma_don_vi === u.ma_don_vi);
    const isP7 = unit?.ma_ky_hieu === 'P7';
    const isP8 = unit?.ma_ky_hieu === 'P8';

    let effectiveRole = baseRole.ma_code;
    let effectiveRoleName = baseRole.ten_vai_tro;
    let effectiveName = u.ho_ten;

    if (baseRole.ma_code === 'CAN_BO' && isP7 && body.subTeam === 'DOI_KE_TOAN') {
      effectiveRole = 'KE_TOAN_P7';
      effectiveRoleName = 'Đội Kế toán · Phòng 7 (Hậu cần)';
      effectiveName = 'Thiếu tá Nguyễn Thị Lan';
    } else if (baseRole.ma_code === 'CAN_BO' && isP7) {
      effectiveRole = 'PHONG_7';
      effectiveRoleName = 'Đội xe · Phòng 7 (Điều phối)';
      effectiveName = 'Trung tá Lê Quốc Bảo';
    } else if (baseRole.ma_code === 'LD_DON_VI' && isP7) {
      effectiveRole = 'LD_PHONG_7';
      effectiveRoleName = 'Lãnh đạo Phòng 7 (Hậu cần)';
      effectiveName = 'Thượng tá Hoàng Đình Tuấn';
    } else if (baseRole.ma_code === 'CAN_BO' && isP8) {
      effectiveRole = 'PHONG_8';
      effectiveRoleName = 'Kế toán Phòng 8 (Tài chính)';
      effectiveName = 'Thiếu tá Nguyễn Thị Hồng';
    } else if (baseRole.ma_code === 'LD_DON_VI' && isP8) {
      effectiveRole = 'LD_PHONG_8';
      effectiveRoleName = 'Lãnh đạo Phòng 8 (Tài chính)';
      effectiveName = 'Thượng tá Phạm Minh Đức';
    } else if (baseRole.ma_code === 'LD_DON_VI') {
      effectiveRoleName = `LĐ ${unit?.ten_don_vi || 'đơn vị'}`;
    } else if (baseRole.ma_code === 'CAN_BO') {
      effectiveRoleName = `Cán bộ ${unit?.ten_don_vi || 'đơn vị'}`;
    }

    const userObj = {
      id: u.ma_nguoi_dung,
      username: u.ten_dang_nhap,
      fullName: effectiveName,
      title: effectiveRole === 'LD_DON_VI' ? getUnitLeaderLabel(unit) : u.chuc_vu,
      role: effectiveRole,
      roleName: effectiveRoleName,
      unitId: unit?.ma_don_vi || u.ma_don_vi,
      unitName: unit?.ten_don_vi || '',
    };
    pushAudit(
      db,
      userObj,
      body.scannedPlate ? 'DANG_NHAP_QUET_BIEN_SO' : 'DANG_NHAP',
      body.scannedPlate ? `${u.ten_dang_nhap} (${body.scannedPlate})` : u.ten_dang_nhap,
      body.scannedPlate
        ? `Lái xe đăng nhập qua quét BKS ${body.scannedPlate} (xác thực 2 lớp PIN)`
        : `Đăng nhập ${userObj.roleName}`
    );
    saveDb(db);
    return { token: `mock-token-${u.ma_nguoi_dung}`, user: userObj };
  }

  if (cleanPath === '/auth/change-password' && method === 'POST') {
    const u = db.users.find((x) => x.ma_nguoi_dung === currentUser?.id);
    if (!u || u.mat_khau !== body.oldPassword) throw new Error('Mật khẩu hiện tại không chính xác');
    const np = String(body.newPassword || '');
    if (np.length < 8 || !/[A-Z]/.test(np) || !/[a-z]/.test(np) || !/[0-9]/.test(np)) {
      throw new Error('Mật khẩu mới phải từ 8 ký tự trở lên, gồm chữ in hoa, chữ thường và chữ số');
    }
    u.mat_khau = body.newPassword;
    pushAudit(db, currentUser, 'DOI_MAT_KHAU', u.ten_dang_nhap, 'Người dùng tự đổi mật khẩu');
    saveDb(db);
    return { ok: true };
  }

  // DASHBOARD
  if (cleanPath === '/dashboard' && method === 'GET') {
    const fuelAlerts = db.fuel
      .filter((f) => f.chenh_lech_pct > 15)
      .map((f) => {
        const v = db.vehicles.find((x) => x.ma_xe === f.ma_xe);
        return { ...f, bien_kiem_soat: v?.bien_kiem_soat, loai_xe: v?.loai_xe };
      });
    const inspectionAlerts = db.vehicles.filter((v) => v.han_dang_kiem && v.han_dang_kiem <= '2027-02-01');
    return {
      stats: {
        vehiclesTotal: db.vehicles.length,
        vehiclesReady: db.vehicles.filter((v) => v.trang_thai === 'SAN_SANG').length,
        pendingUnit: db.requests.filter((r) => r.trang_thai === 'CHO_LD_DON_VI').length,
        pendingDirector: db.requests.filter((r) => r.trang_thai === 'CHO_BAN_GIAM_DOC').length,
        pendingDispatch: db.requests.filter((r) => r.trang_thai === 'DA_DUYET_CHO_XEP').length,
        pendingP7Leader: db.requests.filter((r) => r.trang_thai === 'CHO_LD_PHONG_7').length,
        issuedOrders: db.assignments.filter((a) => a.trang_thai === 'DA_BAN_HANH').length,
        activeTrips: db.assignments.filter((a) => a.trang_thai === 'DANG_THUC_HIEN').length,
        maintenanceVehicles: db.vehicles.filter((v) => v.trang_thai === 'BAO_DUONG').length,
      },
      fuelAlerts,
      inspectionAlerts,
      recentRequests: [...db.requests].reverse().map((r) => enrichRequest(db, r)),
    };
  }

  // REQUESTS (UC01, UC02) — Cách ly chặt theo đúng đơn vị của Lãnh đạo đơn vị
  if (cleanPath === '/requests' && method === 'GET') {
    let rows = [...db.requests].reverse();
    if (currentUser?.role === 'CAN_BO' || currentUser?.role === 'PHONG_8' || currentUser?.role === 'KE_TOAN_P7') {
      rows = rows.filter((r) => r.ma_nguoi_de_nghi === currentUser.id && r.ma_don_vi === currentUser.unitId);
    } else if (currentUser?.role === 'LD_DON_VI' || currentUser?.role === 'LD_PHONG_8') {
      rows = rows.filter((r) => r.ma_don_vi === currentUser.unitId && r.trang_thai !== 'NHAP');
    } else {
      rows = rows.filter((r) => r.trang_thai !== 'NHAP');
    }
    return rows.map((r) => enrichRequest(db, r));
  }

  if (cleanPath === '/requests' && method === 'POST') {
    if (!['CAN_BO', 'LD_DON_VI', 'PHONG_7', 'LD_PHONG_7', 'KE_TOAN_P7', 'PHONG_8', 'LD_PHONG_8'].includes(currentUser?.role)) {
      throw new Error('Chỉ Cán bộ / Giảng viên hoặc Lãnh đạo đơn vị mới được lập phiếu');
    }
    if (new Date(body.tgVeDuKien) <= new Date(body.tgDiDuKien)) throw new Error('Thời gian về phải sau thời gian đi');
    const id = Math.max(0, ...db.requests.map((r) => r.ma_phieu)) + 1;
    const so_phieu = `DX-2026-${String(id).padStart(3, '0')}`;
    const trang_thai = body.isDraft ? 'NHAP' : 'CHO_LD_DON_VI';
    const targetUnitId = Number(body.maDonVi || currentUser.unitId);
    const targetUnit = db.units.find((u) => u.ma_don_vi === targetUnitId);
    const lanhDao = getUnitLeaderLabel(targetUnit);
    db.requests.push({
      ma_phieu: id,
      so_phieu,
      ma_don_vi: targetUnitId,
      ma_nguoi_de_nghi: currentUser.id,
      ten_nguoi_de_nghi: (body.tenNguoiDeNghi || currentUser.fullName || '').trim(),
      lanh_dao_tiep_nhan: lanhDao,
      so_dien_thoai_lien_he: body.soDienThoai || '',
      noi_dung_cong_tac: body.noiDungCongTac,
      so_xe: Number(body.soXe || 1),
      so_cho: Number(body.soCho || 4),
      so_nguoi: Number(body.soNguoi || 2),
      tg_di_du_kien: String(body.tgDiDuKien).replace('T', ' '),
      tg_ve_du_kien: String(body.tgVeDuKien).replace('T', ' '),
      lo_trinh_di: body.loTrinhDi,
      lo_trinh_ve: body.loTrinhVe,
      trang_thai,
      ly_do_tu_choi: null,
    });
    pushAudit(
      db,
      currentUser,
      body.isDraft ? 'LUU_NHAP_DE_XUAT' : 'TAO_PHIEU_DE_XUAT',
      so_phieu,
      `${body.noiDungCongTac} -> chuyển ${lanhDao}`
    );
    saveDb(db);
    return { ma_phieu: id, so_phieu, trang_thai, lanh_dao_tiep_nhan: lanhDao };
  }

  const reqMatch = cleanPath.match(/^\/requests\/(\d+)(?:\/(submit|cancel|approve))?$/);
  if (reqMatch) {
    const id = Number(reqMatch[1]);
    const action = reqMatch[2];
    const r = db.requests.find((x) => x.ma_phieu === id);
    if (!r) throw new Error('Không tìm thấy phiếu đề xuất');

    if (method === 'PUT' && !action) {
      if (!['NHAP', 'CHO_LD_DON_VI'].includes(r.trang_thai)) throw new Error('Không thể sửa phiếu đã qua duyệt');
      Object.assign(r, {
        ma_don_vi: Number(body.maDonVi || r.ma_don_vi),
        ten_nguoi_de_nghi: (body.tenNguoiDeNghi || r.ten_nguoi_de_nghi || currentUser.fullName || '').trim(),
        lanh_dao_tiep_nhan: body.lanhDaoTiepNhan || r.lanh_dao_tiep_nhan,
        so_dien_thoai_lien_he: body.soDienThoai || '',
        noi_dung_cong_tac: body.noiDungCongTac,
        so_xe: Number(body.soXe || 1),
        so_cho: Number(body.soCho || 4),
        so_nguoi: Number(body.soNguoi || 2),
        tg_di_du_kien: String(body.tgDiDuKien).replace('T', ' '),
        tg_ve_du_kien: String(body.tgVeDuKien).replace('T', ' '),
        lo_trinh_di: body.loTrinhDi,
        lo_trinh_ve: body.loTrinhVe,
      });
      pushAudit(db, currentUser, 'SUA_PHIEU_DE_XUAT', r.so_phieu, r.noi_dung_cong_tac);
      saveDb(db);
      return { ok: true };
    }
    if (action === 'submit') {
      r.trang_thai = 'CHO_LD_DON_VI';
      pushAudit(db, currentUser, 'GUI_TRINH_KY', r.so_phieu, 'Chuyển từ Nháp sang Chờ LĐ đơn vị');
      saveDb(db);
      return { ok: true, trang_thai: r.trang_thai };
    }
    if (action === 'cancel') {
      r.trang_thai = 'DA_HUY';
      pushAudit(db, currentUser, 'HUY_PHIEU_DE_XUAT', r.so_phieu, 'Người đề nghị hủy phiếu');
      saveDb(db);
      return { ok: true, trang_thai: 'DA_HUY' };
    }
    if (action === 'approve') {
      if (body.decision === 'TU_CHOI' && !String(body.yKien || '').trim()) {
        throw new Error('Bắt buộc nhập lý do khi từ chối đề nghị');
      }
      if (currentUser?.role === 'LD_DON_VI' || currentUser?.role === 'LD_PHONG_8') {
        if (r.ma_don_vi !== currentUser.unitId) {
          throw new Error('Phiếu này thuộc đơn vị khác, bạn không có quyền ký xác nhận');
        }
        r.trang_thai = body.decision === 'DONG_Y' ? 'CHO_BAN_GIAM_DOC' : 'BI_TU_CHOI';
      } else if (currentUser?.role === 'BAN_GIAM_DOC') {
        r.trang_thai = body.decision === 'DONG_Y' ? 'DA_DUYET_CHO_XEP' : 'BI_TU_CHOI';
      } else if (currentUser?.role === 'LD_PHONG_7') {
        if (r.trang_thai === 'CHO_LD_DON_VI' && r.ma_don_vi === currentUser.unitId) {
          r.trang_thai = body.decision === 'DONG_Y' ? 'CHO_BAN_GIAM_DOC' : 'BI_TU_CHOI';
        } else if (r.trang_thai === 'CHO_LD_PHONG_7') {
          if (body.decision === 'DONG_Y') {
            r.trang_thai = 'DA_BAN_HANH';
            db.assignments.forEach((a) => {
              if (a.ma_phieu === id && a.trang_thai === 'CHO_LD_PHONG_7') a.trang_thai = 'DA_BAN_HANH';
            });
          } else {
            r.trang_thai = 'DA_DUYET_CHO_XEP';
            db.assignments = db.assignments.filter((a) => !(a.ma_phieu === id && a.trang_thai === 'CHO_LD_PHONG_7'));
          }
        } else {
          throw new Error('Phiếu không ở trạng thái chờ Lãnh đạo Phòng 7 xử lý');
        }
      }
      r.ly_do_tu_choi = body.decision === 'TU_CHOI' ? body.yKien : null;
      db.approvals.push({
        ma_phe_duyet: Math.max(0, ...db.approvals.map((a) => a.ma_phe_duyet)) + 1,
        ma_phieu: id,
        ma_lenh: null,
        ma_nguoi_duyet: currentUser.id,
        cap_duyet: currentUser.role,
        ket_qua: body.decision,
        y_kien: body.yKien || '',
        thoi_gian: nowLocal(),
      });
      pushAudit(db, currentUser, `${currentUser.role}_${body.decision}`, r.so_phieu, body.yKien || r.trang_thai);
      saveDb(db);
      return { ok: true, trang_thai: r.trang_thai };
    }
  }

  // DISPATCH & ASSIGNMENTS (UC03, UC04)
  if (cleanPath === '/dispatch/suggest' && method === 'GET') {
    const seats = Number(query.get('seats') || 4);
    const start = query.get('start') || '';
    const end = query.get('end') || '';
    const bufferedEnd = add30Min(end);
    const busyOrders = db.assignments.filter(
      (a) => ['CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(a.trang_thai) && a.khung_gio_bat_dau < bufferedEnd && a.khung_gio_ket_thuc > start
    );
    const busyV = new Set(busyOrders.map((o) => o.ma_xe));
    const busyD = new Set(busyOrders.map((o) => o.ma_lai_xe));
    return {
      vehicles: db.vehicles.filter((v) => v.trang_thai === 'SAN_SANG' && v.so_cho >= seats && !busyV.has(v.ma_xe)),
      drivers: db.drivers.filter((d) => d.trang_thai === 'SAN_SANG' && !busyD.has(d.ma_lai_xe)),
      bufferedEnd,
    };
  }

  if (cleanPath === '/assignments' && method === 'GET') {
    let list = [...db.assignments].reverse();
    if (currentUser?.role === 'LAI_XE') {
      const drv = db.drivers.find((d) => d.ma_nguoi_dung === currentUser.id);
      if (drv) list = list.filter((o) => o.ma_lai_xe === drv.ma_lai_xe && o.trang_thai !== 'CHO_LD_PHONG_7');
    }
    return list.map((o) => enrichAssignment(db, o));
  }

  if (cleanPath === '/assignments' && method === 'POST') {
    const r = db.requests.find((x) => x.ma_phieu === Number(body.maPhieu));
    if (!r) throw new Error('Không tìm thấy phiếu đề xuất');
    const bufferedEnd = add30Min(r.tg_ve_du_kien);
    const conflict = db.assignments.find(
      (a) =>
        ['CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(a.trang_thai) &&
        (a.ma_xe === Number(body.maXe) || a.ma_lai_xe === Number(body.maLaiXe)) &&
        a.khung_gio_bat_dau < bufferedEnd &&
        a.khung_gio_ket_thuc > r.tg_di_du_kien
    );
    if (conflict) throw new Error(`Trùng lịch với lệnh ${conflict.so_lenh} (${conflict.khung_gio_bat_dau} -> ${conflict.khung_gio_ket_thuc})`);
    const id = Math.max(0, ...db.assignments.map((a) => a.ma_lenh)) + 1;
    const so_lenh = `LDX-2026-${String(id).padStart(3, '0')}`;
    const v = db.vehicles.find((x) => x.ma_xe === Number(body.maXe));
    const d = db.drivers.find((x) => x.ma_lai_xe === Number(body.maLaiXe));
    db.assignments.push({
      ma_lenh: id,
      so_lenh,
      ma_phieu: r.ma_phieu,
      ma_xe: Number(body.maXe),
      ma_lai_xe: Number(body.maLaiXe),
      khung_gio_bat_dau: r.tg_di_du_kien,
      khung_gio_ket_thuc: bufferedEnd,
      odo_dau: v?.so_km_hien_tai || 0,
      odo_cuoi: null,
      tong_km_gps: 0,
      km_hn: 0,
      km_v1: 0,
      km_v2: 0,
      km_v3: 0,
      trang_thai: 'CHO_LD_PHONG_7',
      da_nhan_thong_bao: 0,
    });
    r.trang_thai = 'CHO_LD_PHONG_7';
    db.approvals.push({
      ma_phe_duyet: Math.max(0, ...db.approvals.map((a) => a.ma_phe_duyet)) + 1,
      ma_phieu: r.ma_phieu,
      ma_lenh: id,
      ma_nguoi_duyet: currentUser.id,
      cap_duyet: 'PHONG_7',
      ket_qua: 'TRINH_LD_P7',
      y_kien: `Xếp xe ${v?.bien_kiem_soat} · lái xe ${d?.ho_ten || ''}, trình Lãnh đạo Phòng 7 duyệt ban hành`,
      thoi_gian: nowLocal(),
    });
    pushAudit(db, currentUser, 'XEP_XE_TRINH_LD_P7', so_lenh, `Xếp xe ${v?.bien_kiem_soat} (${r.tg_di_du_kien} -> ${bufferedEnd}), chờ LĐ Phòng 7 ký ban hành`);
    saveDb(db);
    return { ma_lenh: id, so_lenh, khung_gio_ket_thuc: bufferedEnd, trang_thai: 'CHO_LD_PHONG_7' };
  }

  const reassignMatch = cleanPath.match(/^\/assignments\/(\d+)\/reassign$/);
  if (reassignMatch && method === 'PATCH') {
    const id = Number(reassignMatch[1]);
    const o = db.assignments.find((x) => x.ma_lenh === id);
    if (!o) throw new Error('Không tìm thấy Lệnh điều xe');
    const nextXe = Number(body.maXe || o.ma_xe);
    const nextLx = Number(body.maLaiXe || o.ma_lai_xe);
    const conflict = db.assignments.find(
      (a) =>
        a.ma_lenh !== id &&
        ['CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(a.trang_thai) &&
        (a.ma_xe === nextXe || a.ma_lai_xe === nextLx) &&
        a.khung_gio_bat_dau < o.khung_gio_ket_thuc &&
        a.khung_gio_ket_thuc > o.khung_gio_bat_dau
    );
    if (conflict) throw new Error(`Trùng lịch với lệnh ${conflict.so_lenh}`);
    o.ma_xe = nextXe;
    o.ma_lai_xe = nextLx;
    pushAudit(db, currentUser, 'DOI_PHAN_CONG_XE_LAI_XE', o.so_lenh, `Xe #${nextXe} · Lái xe #${nextLx}`);
    saveDb(db);
    return { ok: true };
  }

  const assignActionMatch = cleanPath.match(/^\/assignments\/(\d+)\/action$/);
  if (assignActionMatch && method === 'POST') {
    const id = Number(assignActionMatch[1]);
    const o = db.assignments.find((x) => x.ma_lenh === id);
    if (!o) throw new Error('Không tìm thấy Lệnh điều xe');
    const r = db.requests.find((x) => x.ma_phieu === o.ma_phieu);
    const v = db.vehicles.find((x) => x.ma_xe === o.ma_xe);
    if (body.action === 'ACK') o.da_nhan_thong_bao = 1;
    if (body.action === 'START') {
      o.trang_thai = 'DANG_THUC_HIEN';
      if (body.odoDau) o.odo_dau = Number(body.odoDau);
      if (r) r.trang_thai = 'DANG_THUC_HIEN';
      if (v) v.trang_thai = 'DANG_CHAY';
      pushAudit(db, currentUser, 'BAT_DAU_CHUYEN', o.so_lenh, 'Mở bản đồ GPS');
    }
    if (body.action === 'FINISH') {
      o.trang_thai = 'HOAN_THANH';
      if (body.odoCuoi) {
        o.odo_cuoi = Number(body.odoCuoi);
        if (v) v.so_km_hien_tai = Number(body.odoCuoi);
      }
      o.km_hn = Number(body.kmHn || 0);
      o.km_v1 = Number(body.kmV1 || 0);
      o.km_v2 = Number(body.kmV2 || 0);
      o.km_v3 = Number(body.kmV3 || 0);
      if (r) r.trang_thai = 'HOAN_THANH';
      if (v) v.trang_thai = 'SAN_SANG';
      pushAudit(db, currentUser, 'KET_THUC_CHUYEN', o.so_lenh, 'Khóa GPS & chốt km');
    }
    saveDb(db);
    return { ok: true, trang_thai: o.trang_thai };
  }

  // VEHICLES & DRIVERS (Phân quyền chặt: Lái xe chỉ thấy đúng xe phụ trách & xe được phân công)
  if (cleanPath === '/vehicles' && method === 'GET') {
    if (currentUser?.role === 'LAI_XE') {
      const drv = db.drivers.find((d) => d.ma_nguoi_dung === currentUser.id);
      if (!drv) return [];
      const allowedIds = new Set();
      if (drv.ma_xe_phu_trach) allowedIds.add(drv.ma_xe_phu_trach);
      db.assignments
        .filter((a) => a.ma_lai_xe === drv.ma_lai_xe && ['DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(a.trang_thai))
        .forEach((a) => allowedIds.add(a.ma_xe));
      return db.vehicles.filter((v) => allowedIds.has(v.ma_xe));
    }
    return db.vehicles;
  }
  if (cleanPath === '/vehicles' && method === 'POST') {
    const id = Math.max(0, ...db.vehicles.map((v) => v.ma_xe)) + 1;
    db.vehicles.push({
      ma_xe: id,
      bien_kiem_soat: body.bienKiemSoat,
      loai_xe: body.loaiXe,
      so_cho: Number(body.soCho || 7),
      loai_nhien_lieu: body.loaiNhienLieu || 'Xăng RON 95',
      dinh_muc: Number(body.dinhMuc || 9.5),
      so_km_hien_tai: 0,
      ma_thiet_bi_iot: body.maThietBiIoT || null,
      han_dang_kiem: body.hanDangKiem || '2027-06-01',
      trang_thai: 'SAN_SANG',
      che_do_ky_thuat: null,
    });
    pushAudit(db, currentUser, 'THEM_XE', body.bienKiemSoat, body.loaiXe);
    saveDb(db);
    return { ma_xe: id };
  }
  const vehStatusMatch = cleanPath.match(/^\/vehicles\/(\d+)\/status$/);
  if (vehStatusMatch && method === 'PATCH') {
    const v = db.vehicles.find((x) => x.ma_xe === Number(vehStatusMatch[1]));
    if (!v) throw new Error('Không tìm thấy phương tiện');
    v.trang_thai = body.trangThai || 'SAN_SANG';
    pushAudit(db, currentUser, 'CAP_NHAT_TRANG_THAI_XE', v.bien_kiem_soat, v.trang_thai);
    saveDb(db);
    return { ok: true, trang_thai: v.trang_thai };
  }
  const techMatch = cleanPath.match(/^\/vehicles\/(\d+)\/tech-mode$/);
  if (techMatch && method === 'POST') {
    const vId = Number(techMatch[1]);
    if (currentUser?.role === 'LAI_XE') {
      const drv = db.drivers.find((d) => d.ma_nguoi_dung === currentUser.id);
      const allowed = new Set(
        [
          drv?.ma_xe_phu_trach,
          ...db.assignments
            .filter((a) => a.ma_lai_xe === drv?.ma_lai_xe && ['DA_BAN_HANH', 'DANG_THUC_HIEN'].includes(a.trang_thai))
            .map((a) => a.ma_xe),
        ].filter(Boolean)
      );
      if (!allowed.has(vId)) {
        throw new Error('Không có quyền thao tác với phương tiện không được phân công');
      }
    }
    const v = db.vehicles.find((x) => x.ma_xe === vId);
    if (v) {
      v.che_do_ky_thuat = body.mode || null;
      pushAudit(db, currentUser, body.mode ? 'BAT_CHE_DO_KY_THUAT' : 'TAT_CHE_DO_KY_THUAT', v.bien_kiem_soat, body.mode || 'Tắt chế độ');
      saveDb(db);
    }
    return { ok: true, che_do_ky_thuat: body.mode || null };
  }
  if (cleanPath === '/drivers' && method === 'GET') return db.drivers;

  // FUEL & MAINTENANCE
  if (cleanPath === '/fuel' && method === 'GET') {
    return [...db.fuel].reverse().map((f) => {
      const v = db.vehicles.find((x) => x.ma_xe === f.ma_xe);
      return { ...f, bien_kiem_soat: v?.bien_kiem_soat, loai_xe: v?.loai_xe };
    });
  }
  if (cleanPath === '/fuel' && method === 'POST') {
    const v = db.vehicles.find((x) => x.ma_xe === Number(body.maXe));
    const norm = v ? (Number(body.kmDaChay || 400) * v.dinh_muc) / 100 : 35;
    const soLit = Number(body.soLit || 0);
    const diff = norm > 0 ? Number((((soLit - norm) / norm) * 100).toFixed(1)) : 0;
    const id = Math.max(0, ...db.fuel.map((f) => f.ma_cap)) + 1;
    db.fuel.push({
      ma_cap: id,
      ma_xe: Number(body.maXe),
      ngay_do: body.ngayDo || nowLocal().slice(0, 10),
      so_lit: soLit,
      thanh_tien: Number(body.thanhTien || 0),
      odo_luc_do: v?.so_km_hien_tai || 0,
      dinh_muc_du_kien: Number(norm.toFixed(1)),
      chenh_lech_pct: diff,
      nguoi_nop: currentUser?.fullName || '',
      anh_hoa_don_ten: body.anhHoaDonTen || '',
      anh_hoa_don_data: body.anhHoaDonData || '',
      ghi_chu: body.ghiChu || (diff > 15 ? 'Vượt ngưỡng cảnh báo 15%' : 'Đạt định mức'),
    });
    pushAudit(db, currentUser, 'NHAP_HOA_DON_XANG', v?.bien_kiem_soat || `#${body.maXe}`, `${soLit}L (${diff}%)`);
    saveDb(db);
    return { ma_cap: id, dinh_muc_du_kien: Number(norm.toFixed(1)), chenh_lech_pct: diff };
  }
  if (cleanPath === '/maintenance' && method === 'GET') {
    return db.maintenance.map((m) => ({
      ...m,
      bien_kiem_soat: db.vehicles.find((v) => v.ma_xe === m.ma_xe)?.bien_kiem_soat || '',
    }));
  }

  // ACCOUNTING (Phòng 8 - Tài chính: Quyết toán nhiên liệu & bảo dưỡng)
  const fuelSettleMatch = cleanPath.match(/^\/accounting\/fuel\/(\d+)\/settle$/);
  if (fuelSettleMatch && method === 'POST') {
    const f = db.fuel.find((x) => x.ma_cap === Number(fuelSettleMatch[1]));
    if (!f) throw new Error('Không tìm thấy chứng từ nhiên liệu');
    f.trang_thai_kt = body.status || 'DA_QUYET_TOAN';
    if (body.note) f.ghi_chu_kt = body.note;
    pushAudit(db, currentUser, 'QUYET_TOAN_XANG', `CPX-${f.ma_cap}`, `${f.trang_thai_kt}${body.note ? `: ${body.note}` : ''}`);
    saveDb(db);
    return { ok: true, trang_thai_kt: f.trang_thai_kt };
  }
  const maintSettleMatch = cleanPath.match(/^\/accounting\/maintenance\/(\d+)\/settle$/);
  if (maintSettleMatch && method === 'POST') {
    const m = db.maintenance.find((x) => x.ma_bao_duong === Number(maintSettleMatch[1]));
    if (!m) throw new Error('Không tìm thấy chứng từ bảo dưỡng');
    m.trang_thai_kt = body.status || 'DA_QUYET_TOAN';
    pushAudit(db, currentUser, 'QUYET_TOAN_BAO_DUONG', `BD-${m.ma_bao_duong}`, m.trang_thai_kt);
    saveDb(db);
    return { ok: true, trang_thai_kt: m.trang_thai_kt };
  }

  // DRIVER NOTIFICATIONS (Lệnh thông báo trực tiếp từ Phòng 7 / Ban GĐ xuống Lái xe)
  if (cleanPath === '/driver-notifications' && method === 'GET') {
    db.driverNotifications = db.driverNotifications || [];
    let list = [...db.driverNotifications].reverse();
    if (currentUser?.role === 'LAI_XE') {
      const drv = db.drivers.find((d) => d.ma_nguoi_dung === currentUser.id);
      list = drv ? list.filter((n) => !n.ma_lai_xe || n.ma_lai_xe === drv.ma_lai_xe) : [];
    }
    return list;
  }
  if (cleanPath === '/driver-notifications' && method === 'POST') {
    if (!['PHONG_7', 'LD_PHONG_7', 'BAN_GIAM_DOC'].includes(currentUser?.role)) {
      throw new Error('Chỉ Phòng 7 hoặc Ban Giám đốc mới được gửi lệnh thông báo tới lái xe');
    }
    db.driverNotifications = db.driverNotifications || [];
    const id = Math.max(0, ...db.driverNotifications.map((n) => n.id)) + 1;
    const item = {
      id,
      ma_xe: body.maXe || null,
      bien_kiem_soat: body.bienKiemSoat || '',
      ma_lai_xe: body.maLaiXe || null,
      ten_lai_xe: body.tenLaiXe || '',
      nguoi_gui: currentUser?.fullName || 'Phòng 7',
      noi_dung: String(body.noiDung || '').trim(),
      thoi_gian: nowLocal(),
      da_doc: 0,
    };
    db.driverNotifications.push(item);
    pushAudit(db, currentUser, 'GUI_THONG_BAO_LAI_XE', item.bien_kiem_soat || 'LAI_XE', `${item.ten_lai_xe}: ${item.noi_dung}`);
    saveDb(db);
    return item;
  }
  const notifReadMatch = cleanPath.match(/^\/driver-notifications\/(\d+)\/read$/);
  if (notifReadMatch && method === 'POST') {
    db.driverNotifications = db.driverNotifications || [];
    const n = db.driverNotifications.find((x) => x.id === Number(notifReadMatch[1]));
    if (n) {
      n.da_doc = 1;
      saveDb(db);
    }
    return { ok: true };
  }

  // GPS (UC05 / UC09) — Phân quyền chặt: chỉ Ban GĐ, Phòng 7 xem toàn đội; Lái xe chỉ xem xe của chính mình; các vai trò khác bị chặn
  if (cleanPath === '/gps/active' && method === 'GET') {
    if (!['PHONG_7', 'LD_PHONG_7', 'BAN_GIAM_DOC', 'LAI_XE'].includes(currentUser?.role)) {
      throw new Error('Không có quyền truy cập vị trí GPS phương tiện công vụ');
    }
    let activeOrders = db.assignments.filter((o) => o.trang_thai === 'DANG_THUC_HIEN');
    if (currentUser?.role === 'LAI_XE') {
      const drv = db.drivers.find((d) => d.ma_nguoi_dung === currentUser.id);
      activeOrders = drv ? activeOrders.filter((o) => o.ma_lai_xe === drv.ma_lai_xe) : [];
    }
    return activeOrders.map((o) => ({
      ...enrichAssignment(db, o),
      points: db.gpsPoints.filter((p) => p.ma_lenh === o.ma_lenh),
    }));
  }
  if (cleanPath === '/gps/ingest' && method === 'POST') {
    const v = db.vehicles.find((x) => x.ma_thiet_bi_iot === body.deviceId);
    if (!v) return { ok: false };
    let order = db.assignments.find((o) => o.ma_xe === v.ma_xe && o.trang_thai === 'DANG_THUC_HIEN');
    let eventNote = '';
    if (!order && !v.che_do_ky_thuat && body.acc === 1 && Number(body.speed || 0) > 10) {
      order = db.assignments.find((o) => o.ma_xe === v.ma_xe && o.trang_thai === 'DA_BAN_HANH');
      if (order) {
        order.trang_thai = 'DANG_THUC_HIEN';
        v.trang_thai = 'DANG_CHAY';
        const r = db.requests.find((x) => x.ma_phieu === order.ma_phieu);
        if (r) r.trang_thai = 'DANG_THUC_HIEN';
        eventNote = 'Tự động mở chuyến & GPS';
      }
    }
    if (order) {
      const prevPts = db.gpsPoints.filter((p) => p.ma_lenh === order.ma_lenh);
      const last = prevPts[prevPts.length - 1];
      if (last) {
        order.tong_km_gps = Number((order.tong_km_gps + haversineKm(last.lat, last.lon, body.lat, body.lon)).toFixed(2));
      }
      db.gpsPoints.push({ ma_lenh: order.ma_lenh, lat: body.lat, lon: body.lon, speed: body.speed || 0, acc: body.acc ? 1 : 0, harshBrake: body.harshBrake ? 1 : 0 });
      saveDb(db);
      return { ok: true, plate: v.bien_kiem_soat, orderCode: order.so_lenh, speed: body.speed || 0, acc: body.acc, totalKm: order.tong_km_gps, harshBrake: body.harshBrake, eventNote };
    }
    return { ok: true, ignored: true };
  }

  // REPORTS (UC05)
  if (cleanPath === '/reports/summary' && method === 'GET') {
    const byVehicle = db.vehicles.map((v) => {
      const myOrders = db.assignments.filter((a) => a.ma_xe === v.ma_xe);
      const myFuel = db.fuel.filter((f) => f.ma_xe === v.ma_xe);
      return {
        bien_kiem_soat: v.bien_kiem_soat,
        loai_xe: v.loai_xe,
        so_chuyen: myOrders.length,
        tong_km_gps: Number(myOrders.reduce((s, a) => s + Number(a.tong_km_gps || 0), 0).toFixed(2)),
        tong_lit_xang: Number(myFuel.reduce((s, f) => s + Number(f.so_lit || 0), 0).toFixed(1)),
        tong_tien_xang: myFuel.reduce((s, f) => s + Number(f.thanh_tien || 0), 0),
      };
    });
    return { byVehicle };
  }

  // ADMIN (UC10 - A7 QUAN_TRI)
  if (cleanPath === '/admin/users' && method === 'GET') {
    return db.users.map((u) => ({
      ...u,
      ten_don_vi: db.units.find((d) => d.ma_don_vi === u.ma_don_vi)?.ten_don_vi || '',
      ten_vai_tro: db.roles.find((r) => r.ma_vai_tro === u.ma_vai_tro)?.ten_vai_tro || '',
    }));
  }
  if (cleanPath === '/admin/users' && method === 'POST') {
    if (db.users.some((u) => u.ten_dang_nhap === body.tenDangNhap)) throw new Error('Tên đăng nhập đã tồn tại');
    const id = Math.max(0, ...db.users.map((u) => u.ma_nguoi_dung)) + 1;
    db.users.push({
      ma_nguoi_dung: id,
      ma_don_vi: Number(body.maDonVi),
      ma_vai_tro: Number(body.maVaiTro),
      ho_ten: body.hoTen,
      chuc_vu: body.chucVu || '',
      ten_dang_nhap: body.tenDangNhap,
      mat_khau: body.matKhau || '123456',
      trang_thai: 'HOAT_DONG',
    });
    pushAudit(db, currentUser, 'TAO_TAI_KHOAN', body.tenDangNhap, `Tạo tài khoản cho ${body.hoTen}`);
    saveDb(db);
    return { ma_nguoi_dung: id };
  }
  const userStatusMatch = cleanPath.match(/^\/admin\/users\/(\d+)\/status$/);
  if (userStatusMatch && method === 'PATCH') {
    const u = db.users.find((x) => x.ma_nguoi_dung === Number(userStatusMatch[1]));
    if (!u) throw new Error('Không tìm thấy tài khoản');
    if (u.ma_nguoi_dung === currentUser?.id) throw new Error('Không thể tự khóa tài khoản đang đăng nhập');
    u.trang_thai = body.trangThai;
    pushAudit(db, currentUser, body.trangThai === 'BI_KHOA' ? 'KHOA_TAI_KHOAN' : 'MO_KHOA_TAI_KHOAN', u.ten_dang_nhap, body.trangThai);
    saveDb(db);
    return { ok: true };
  }
  if (cleanPath === '/admin/roles' && method === 'GET') return db.roles;
  if (cleanPath === '/admin/units' && method === 'GET') return db.units;
  if (cleanPath === '/admin/units' && method === 'POST') {
    const id = Math.max(0, ...db.units.map((u) => u.ma_don_vi)) + 1;
    db.units.push({
      ma_don_vi: id,
      ma_ky_hieu: `DV_${id}`,
      ten_don_vi: body.tenDonVi,
      so_dien_thoai: body.soDienThoai || '',
      ghi_chu: body.ghiChu || '',
    });
    pushAudit(db, currentUser, 'THEM_DON_VI', body.tenDonVi, body.ghiChu || '');
    saveDb(db);
    return { ma_don_vi: id };
  }
  if (cleanPath === '/admin/iot-certs' && method === 'GET') {
    return db.vehicles.map((v) => {
      const revoked = String(v.ma_thiet_bi_iot || '').startsWith('REVOKED:');
      const rawId = v.ma_thiet_bi_iot ? String(v.ma_thiet_bi_iot).replace(/^REVOKED:/, '') : null;
      return {
        ma_xe: v.ma_xe,
        bien_kiem_soat: v.bien_kiem_soat,
        loai_xe: v.loai_xe,
        ma_thiet_bi_iot: rawId,
        cert_status: !rawId ? 'CHUA_GAN' : revoked ? 'DA_THU_HOI' : 'HIEU_LUC',
        fingerprint: rawId ? simpleHash(`TLS:${rawId}`).slice(0, 20).toUpperCase() : null,
      };
    });
  }
  const certMatch = cleanPath.match(/^\/admin\/iot-certs\/(\d+)\/toggle$/);
  if (certMatch && method === 'POST') {
    const v = db.vehicles.find((x) => x.ma_xe === Number(certMatch[1]));
    if (!v) throw new Error('Không tìm thấy phương tiện');
    if (!v.ma_thiet_bi_iot) {
      v.ma_thiet_bi_iot = `ESP32-GPS-${String(v.ma_xe).padStart(2, '0')}`;
      pushAudit(db, currentUser, 'CAP_CHUNG_CHI_IOT', v.ma_thiet_bi_iot, `Cấp chứng chỉ cho ${v.bien_kiem_soat}`);
      saveDb(db);
      return { ok: true, cert_status: 'HIEU_LUC' };
    }
    const isRevoked = String(v.ma_thiet_bi_iot).startsWith('REVOKED:');
    v.ma_thiet_bi_iot = isRevoked ? String(v.ma_thiet_bi_iot).replace(/^REVOKED:/, '') : `REVOKED:${v.ma_thiet_bi_iot}`;
    pushAudit(db, currentUser, isRevoked ? 'CAP_LAI_CHUNG_CHI_IOT' : 'THU_HOI_CHUNG_CHI_IOT', v.bien_kiem_soat, v.ma_thiet_bi_iot);
    saveDb(db);
    return { ok: true, cert_status: isRevoked ? 'HIEU_LUC' : 'DA_THU_HOI' };
  }
  if (cleanPath === '/admin/audit' && method === 'GET') {
    return {
      logs: [...db.audit].reverse(),
      integrity: { valid: true, message: `Chuỗi băm niêm phong ${db.audit.length} dòng nhật ký toàn vẹn 100%.` },
    };
  }

  throw new Error(`Endpoint không hỗ trợ: ${method} ${cleanPath}`);
}
