# Backend (Khung thư mục sẵn sàng — chưa bật server)

Hiện tại `frontend/` đang chạy độc lập 100% bằng Mock API (`frontend/src/shared/api.js`).
Khi bắt đầu triển khai Backend thật:
- `src/modules/requests/` — Lập, sửa, lưu nháp, hủy phiếu Phần I (UC1, UC2)
- `src/modules/approvals/` — Ký duyệt 3 cấp: LĐ đơn vị → Ban GĐ → LĐ Phòng 7 (UC3, UC4)
- `src/modules/dispatch/` — Xếp xe, khóa lịch chống trùng + 30p đệm (UC6)
- `src/modules/gps/` — Thu nhận gói tin ESP32 & Giám sát cấp phép (UC9)
- `src/modules/accounting/` — Đội Kế toán (Phòng 7) & Phòng 8: quyết toán, dự trù kinh phí
- `src/modules/admin/` — Tài khoản, Đơn vị, Chứng chỉ IoT, Nhật ký SHA-256 (UC10)

Xác thực JWT và RBAC nhập trực tiếp từ `../auth-jwt/`, cấu trúc CSDL nằm trong `../database/`.
