# Thư mục `activity/` — Luồng Hoạt Động (Activity Workflow) & Nhật Ký Hoạt Động (Audit Trail)

Thư mục này tách riêng toàn bộ **nghiệp vụ hoạt động** khỏi tầng API (`backend/`) để dễ kiểm soát, kiểm thử độc lập và đối chiếu trực tiếp với **Biểu đồ Hoạt động (Activity Diagram)** trong tài liệu Phân tích Thiết kế Hệ thống (T07).

## Cấu trúc
- `workflow.machine.js`: Máy trạng thái (State Machine) kiểm soát chặt luồng 4 cấp:
  `Cán bộ (CHO_LD_DON_VI)` → `LĐ Đơn vị (CHO_BGD_DUYET)` → `Ban Giám đốc (DA_DUYET_CHO_XE)` → `Đội xe P7 (CHO_LD_P7_KY)` → `LĐ Phòng 7 (DA_BAN_HANH_LENH)` → `Lái xe Xuất cổng (DANG_THUC_HIEN)` → `Lái xe Nhập cổng (HOAN_THANH)`.
- `audit.logger.js`: Bộ ghi nhật ký hoạt động (`nhat_ky_he_thong`) có chuỗi băm **SHA-256** chống sửa xóa dữ liệu.
- `index.js`: Export tập trung cho `backend/` sử dụng.
