// Module Activity Workflow (State Machine chuẩn đặc tả PTTKHT — T07)
// Kiểm soát toàn bộ luồng chuyển trạng thái phiếu đề nghị & lệnh điều xe

const REQUEST_STATUS = Object.freeze({
  CHO_LD_DON_VI: 'CHO_LD_DON_VI',       // Cán bộ gửi -> Chờ Trưởng/Phó đơn vị xác nhận
  CHO_BGD_DUYET: 'CHO_BGD_DUYET',       // LĐ đơn vị ký -> Chờ Ban Giám đốc duyệt chủ trương
  DA_DUYET_CHO_XE: 'DA_DUYET_CHO_XE',   // BGD duyệt -> Chờ Đội xe Phòng 7 xếp xe & tài xế
  CHO_LD_P7_KY: 'CHO_LD_P7_KY',         // Đội xe P7 xếp xong -> Chờ Lãnh đạo Phòng 7 ký Lệnh
  DA_BAN_HANH_LENH: 'DA_BAN_HANH_LENH', // LĐ P7 ký xong -> Đã ban hành Lệnh, đẩy xuống Lái xe
  DANG_THUC_HIEN: 'DANG_THUC_HIEN',     // Lái xe xác nhận xuất cổng & đang thực hiện chuyến
  HOAN_THANH: 'HOAN_THANH',             // Lái xe xác nhận nhập cổng -> Hoàn thành chuyến
  BI_TRA_LAI: 'BI_TRA_LAI',             // Trả lại (LĐ đơn vị / BGD / LĐ P7)
  DA_HUY: 'DA_HUY',                     // Hủy phiếu trước khi xuất cổng
});

// Bản đồ chuyển trạng thái hợp lệ: { [fromStatus]: [{ to, roles, action }] }
const ALLOWED_TRANSITIONS = Object.freeze({
  [REQUEST_STATUS.CHO_LD_DON_VI]: [
    { to: REQUEST_STATUS.CHO_BGD_DUYET, roles: ['LD_DON_VI'], action: 'DUYET_CAP_1' },
    { to: REQUEST_STATUS.BI_TRA_LAI, roles: ['LD_DON_VI'], action: 'TRA_LAI_CAP_1' },
    { to: REQUEST_STATUS.DA_HUY, roles: ['NGUOI_DE_XUAT', 'LD_DON_VI'], action: 'HUY_PHIEU' },
  ],
  [REQUEST_STATUS.CHO_BGD_DUYET]: [
    { to: REQUEST_STATUS.DA_DUYET_CHO_XE, roles: ['BAN_GIAM_DOC'], action: 'DUYET_BGD' },
    { to: REQUEST_STATUS.BI_TRA_LAI, roles: ['BAN_GIAM_DOC'], action: 'TRA_LAI_BGD' },
    { to: REQUEST_STATUS.DA_HUY, roles: ['BAN_GIAM_DOC'], action: 'HUY_PHIEU' },
  ],
  [REQUEST_STATUS.DA_DUYET_CHO_XE]: [
    { to: REQUEST_STATUS.CHO_LD_P7_KY, roles: ['DOI_XE_P7', 'LD_PHONG_7'], action: 'XEP_XE_P7' },
    { to: REQUEST_STATUS.BI_TRA_LAI, roles: ['DOI_XE_P7', 'LD_PHONG_7'], action: 'TRA_LAI_P7' },
  ],
  [REQUEST_STATUS.CHO_LD_P7_KY]: [
    { to: REQUEST_STATUS.DA_BAN_HANH_LENH, roles: ['LD_PHONG_7'], action: 'KY_BAN_HANH_LENH' },
    { to: REQUEST_STATUS.DA_DUYET_CHO_XE, roles: ['LD_PHONG_7'], action: 'TRA_LAI_DOI_XE' },
  ],
  [REQUEST_STATUS.DA_BAN_HANH_LENH]: [
    { to: REQUEST_STATUS.DANG_THUC_HIEN, roles: ['LAI_XE', 'DOI_XE_P7'], action: 'XUAT_CONG' },
    { to: REQUEST_STATUS.DA_HUY, roles: ['LD_PHONG_7', 'BAN_GIAM_DOC'], action: 'HUY_LENH' },
  ],
  [REQUEST_STATUS.DANG_THUC_HIEN]: [
    { to: REQUEST_STATUS.HOAN_THANH, roles: ['LAI_XE', 'DOI_XE_P7'], action: 'NHAP_CONG' },
  ],
  [REQUEST_STATUS.BI_TRA_LAI]: [
    { to: REQUEST_STATUS.CHO_LD_DON_VI, roles: ['NGUOI_DE_XUAT'], action: 'GUI_LAI_DE_NGHI' },
    { to: REQUEST_STATUS.DA_HUY, roles: ['NGUOI_DE_XUAT'], action: 'HUY_PHIEU' },
  ],
  [REQUEST_STATUS.HOAN_THANH]: [],
  [REQUEST_STATUS.DA_HUY]: [],
});

const ACTIVITY_ACTIONS = Object.freeze({
  DANG_NHAP: 'DANG_NHAP',
  DOI_MAT_KHAU: 'DOI_MAT_KHAU',
  TAO_DE_NGHI: 'TAO_DE_NGHI',
  DUYET_CAP_1: 'DUYET_CAP_1',
  TRA_LAI_CAP_1: 'TRA_LAI_CAP_1',
  DUYET_BGD: 'DUYET_BGD',
  TRA_LAI_BGD: 'TRA_LAI_BGD',
  XEP_XE_P7: 'XEP_XE_P7',
  KY_BAN_HANH_LENH: 'KY_BAN_HANH_LENH',
  XUAT_CONG: 'XUAT_CONG',
  NHAP_CONG: 'NHAP_CONG',
  HUY_PHIEU: 'HUY_PHIEU',
  THEM_PHUONG_TIEN: 'THEM_PHUONG_TIEN',
  DOI_TRANG_THAI_XE: 'DOI_TRANG_THAI_XE',
  BAT_CHE_DO_KY_THUAT: 'BAT_CHE_DO_KY_THUAT',
  CAP_NHIEN_LIEU: 'CAP_NHIEN_LIEU',
  BAO_DUONG: 'BAO_DUONG',
  CAP_NHAT_GIA_XANG: 'CAP_NHAT_GIA_XANG',
  CAP_CHUNG_CHI_IOT: 'CAP_CHUNG_CHI_IOT',
  THU_HOI_CHUNG_CHI_IOT: 'THU_HOI_CHUNG_CHI_IOT',
});

function canTransition(fromStatus, toStatus, actorRole) {
  const edges = ALLOWED_TRANSITIONS[fromStatus] || [];
  const match = edges.find((e) => e.to === toStatus);
  if (!match) {
    return { allowed: false, reason: `Không thể chuyển trạng thái từ ${fromStatus} sang ${toStatus}` };
  }
  if (!match.roles.includes(actorRole)) {
    return {
      allowed: false,
      reason: `Vai trò ${actorRole} không có quyền thực hiện bước ${match.action}`,
    };
  }
  return { allowed: true, action: match.action };
}

function getNextTransitions(fromStatus, actorRole) {
  const edges = ALLOWED_TRANSITIONS[fromStatus] || [];
  if (!actorRole) return edges;
  return edges.filter((e) => e.roles.includes(actorRole));
}

module.exports = {
  REQUEST_STATUS,
  ALLOWED_TRANSITIONS,
  ACTIVITY_ACTIONS,
  canTransition,
  getNextTransitions,
};
