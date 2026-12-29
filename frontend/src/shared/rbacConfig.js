import {
  LayoutDashboard,
  FilePlus2,
  CheckSquare,
  CalendarClock,
  MapPin,
  Smartphone,
  Car,
  FileSpreadsheet,
  FileText,
  ShieldCheck,
  Calculator,
} from 'lucide-react';

/**
 * Bảng cấu hình phân quyền & ánh xạ Use Case -> Màn hình (Single Source of Truth).
 * Khi cần sửa bug một phân hệ, tra đúng `moduleFile` tương ứng.
 */
export const ROLE_DEFAULT_PAGE = {
  CAN_BO: 'requests',        // A1 -> Vào thẳng Đề nghị xe (UC1, UC2)
  LD_DON_VI: 'approvals',    // A2 -> Vào thẳng Ký duyệt đơn vị (UC3)
  BAN_GIAM_DOC: 'dashboard', // A3 -> Vào thẳng Tổng quan toàn Học viện
  PHONG_7: 'dashboard',      // A4a (Đội xe · Phòng 7) -> Vào thẳng Tổng quan & Điều phối
  KE_TOAN_P7: 'accounting',  // A4c (Đội Kế toán · Phòng 7) -> Vào thẳng Kế toán & Thống kê chi phí
  LD_PHONG_7: 'approvals',   // A4b (Lãnh đạo Phòng 7) -> Vào thẳng Ký duyệt ban hành Lệnh
  PHONG_8: 'accounting',     // Phòng 8 (Tài chính) -> Vào thẳng Kế toán & Quyết toán
  LD_PHONG_8: 'accounting',  // Lãnh đạo Phòng 8 -> Vào thẳng Kế toán & Quyết toán
  LAI_XE: 'driver',          // A5 -> Vào thẳng Chuyến đi (UC8)
  QUAN_TRI: 'settings',      // A7 -> Vào thẳng Quản trị & Bảo mật (UC10)
};

export const NAV_ITEMS = [
  {
    id: 'dashboard',
    group: 'Điều hành',
    label: 'Tổng quan',
    useCase: 'UI-02 · Điều hành & Cảnh báo',
    moduleFile: 'src/features/dashboard/DashboardPage.jsx',
    icon: LayoutDashboard,
    // Ban Giám đốc (A3), Cán bộ Phòng 7 & Lãnh đạo Phòng 7 xem Tổng quan đội xe
    roles: ['BAN_GIAM_DOC', 'PHONG_7', 'LD_PHONG_7'],
  },
  {
    id: 'requests',
    group: 'Đề nghị & Phê duyệt',
    label: 'Đề nghị xe',
    useCase: 'UC1, UC2 · Mọi cán bộ, giảng viên các Phòng/Khoa/Trung tâm',
    moduleFile: 'src/features/requests/RequestsPage.jsx (mode="requests")',
    icon: FilePlus2,
    roles: ['CAN_BO', 'LD_DON_VI', 'PHONG_7', 'LD_PHONG_7', 'KE_TOAN_P7', 'PHONG_8', 'LD_PHONG_8'],
  },
  {
    id: 'approvals',
    group: 'Đề nghị & Phê duyệt',
    label: 'Ký duyệt',
    useCase: 'UC3 (A2 LĐ đơn vị), UC4 (A3 Ban GĐ), Ký ban hành Lệnh (LĐ Phòng 7)',
    moduleFile: 'src/features/requests/RequestsPage.jsx (mode="approvals")',
    icon: CheckSquare,
    roles: ['LD_DON_VI', 'BAN_GIAM_DOC', 'LD_PHONG_7', 'LD_PHONG_8'],
  },
  {
    id: 'dispatch',
    group: 'Điều phối & Hành trình',
    label: 'Điều phối xe',
    useCase: 'UC6 · A4 Phòng 7 xếp xe chống trùng',
    moduleFile: 'src/features/dispatch/DispatchPage.jsx',
    icon: CalendarClock,
    roles: ['PHONG_7'],
    children: [
      { id: 'schedule', label: 'Lịch xe hằng ngày' },
      { id: 'dispatch', label: 'Điều xe & Lệnh điều xe' },
      { id: 'fleet', label: 'Tình trạng 16 phương tiện' },
      { id: 'drivers', label: 'Phân công tài xế' },
    ],
  },
  {
    id: 'map',
    group: 'Điều phối & Hành trình',
    label: 'Bản đồ GPS',
    useCase: 'UC9 · Giám sát GPS cấp phép (tách khỏi A7)',
    moduleFile: 'src/features/gps-map/MapPage.jsx',
    icon: MapPin,
    roles: ['PHONG_7', 'LD_PHONG_7', 'BAN_GIAM_DOC'],
  },
  {
    id: 'driver',
    group: 'Tác nghiệp Lái xe',
    label: 'Chuyến đi (Lái xe)',
    useCase: 'UC8 · A5 Nhận lệnh, kỹ thuật, ODO, xăng',
    moduleFile: 'src/features/driver/DriverPage.jsx',
    icon: Smartphone,
    roles: ['LAI_XE'],
    children: [
      { id: 'orders', label: 'Lệnh điều xe của tôi' },
      { id: 'fuel', label: 'Hóa đơn đổ xăng' },
    ],
  },
  {
    id: 'assets',
    group: 'Tài sản & Báo cáo',
    label: 'Xe, Xăng & Bảo dưỡng',
    useCase: 'UC7 · A4 Quản lý đội xe, nhiên liệu, bảo dưỡng',
    moduleFile: 'src/features/assets/AssetsPage.jsx',
    icon: Car,
    roles: ['PHONG_7'],
    children: [
      { id: 'vehicles', label: 'Danh sách xe (16)' },
      { id: 'drivers', label: 'Đội ngũ lái xe' },
      { id: 'fuel', label: 'Đối soát nhiên liệu' },
      { id: 'maint', label: 'Lịch bảo dưỡng' },
    ],
  },
  {
    id: 'accounting',
    group: 'Tài chính & Báo cáo',
    label: 'Kế toán & Thống kê',
    useCase: 'Đội Kế toán (Phòng 7) & Phòng 8 · Quyết toán, thống kê & ước tính kinh phí tháng',
    moduleFile: 'src/features/accounting/AccountingPage.jsx',
    icon: Calculator,
    roles: ['KE_TOAN_P7', 'LD_PHONG_7', 'PHONG_8', 'LD_PHONG_8'],
    children: [
      { id: 'forecast', label: 'Ước tính kinh phí theo km' },
      { id: 'fuel', label: 'Quyết toán nhiên liệu' },
      { id: 'maint', label: 'Quyết toán bảo dưỡng' },
      { id: 'by-vehicle', label: 'Thống kê chi phí theo xe' },
    ],
  },
  {
    id: 'reports',
    group: 'Tài chính & Báo cáo',
    label: 'Xuất báo cáo',
    useCase: 'UC5 · Xuất Excel (.xlsx) & PDF chuẩn NĐ30',
    moduleFile: 'src/features/reports-admin/ReportsAdminPage.jsx',
    icon: FileSpreadsheet,
    roles: ['PHONG_7', 'LD_PHONG_7', 'KE_TOAN_P7', 'PHONG_8', 'LD_PHONG_8', 'BAN_GIAM_DOC'],
  },
  {
    id: 'order-forms',
    group: 'Kiểm soát giấy tờ',
    label: 'Biểu mẫu Lệnh điều xe',
    useCase: 'Kiểm soát giấy tờ & biểu mẫu Lệnh điều xe chính thức (mọi đối tượng)',
    moduleFile: 'src/features/order-forms/OrderFormsPage.jsx',
    icon: FileText,
    roles: [
      'CAN_BO',
      'LD_DON_VI',
      'BAN_GIAM_DOC',
      'PHONG_7',
      'LD_PHONG_7',
      'KE_TOAN_P7',
      'PHONG_8',
      'LD_PHONG_8',
      'LAI_XE',
      'QUAN_TRI',
    ],
  },
  {
    id: 'settings',
    group: 'Quản trị hệ thống',
    label: 'Quản trị & Bảo mật',
    useCase: 'UC10 · A7 Tài khoản, Đơn vị, IoT Cert, Audit SHA-256',
    moduleFile: 'src/features/settings/SettingsPage.jsx',
    icon: ShieldCheck,
    roles: ['QUAN_TRI'],
    children: [
      { id: 'users', label: 'Tài khoản & Phân quyền' },
      { id: 'units', label: 'Danh mục Đơn vị' },
      { id: 'iot', label: 'Chứng chỉ Thiết bị GPS' },
      { id: 'audit', label: 'Nhật ký Audit SHA-256' },
      { id: 'rules', label: 'Quy chế & Định mức' },
    ],
  },
];

export function getDefaultPageForRole(role) {
  return ROLE_DEFAULT_PAGE[role] || 'requests';
}
