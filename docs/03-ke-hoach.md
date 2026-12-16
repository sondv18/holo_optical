# 03 · Kế hoạch xây dựng — HOLO Optical

Nguyên tắc:
- **Dựng từ khuôn HOLO Pharmacy** (`D:/ai_code/holo_pharmacy`, chỉ đọc), giữ đăng nhập, phân quyền + PIN,
  i18n, giao diện, launcher Windows, bộ cài, Docker, CI, bán hàng, mã vạch, tồn kho, lõi lô + hạn dùng;
  bỏ phần riêng của thuốc; thêm đo mắt + đơn kính. Khuôn gốc: `D:/ai_code/content_holoai/docs/KHUON-DU-AN.md`.
- **Mỗi giai đoạn kết thúc bằng một bản dùng được.** Test đặt tên theo mã BR trong `02-dac-ta.md`.
- Giấy phép & miễn trừ bắt buộc: `MIEN-TRU-TRACH-NHIEM.md`, `DIEU-KHOAN-BO-SUNG.md`, `SECURITY.md`,
  ô đồng ý ở màn Thiết lập lần đầu.

## Tên

| | Giá trị |
|---|---|
| Tên hiển thị | HOLO Optical |
| Tên kỹ thuật (exe, thư mục dữ liệu, registry, mutex) | `OpticalHoloAI` |
| Repo dự kiến | `sondv18/holo_optical` (thư mục máy `D:/ai_code/holo_optical`) — **chưa tạo** |
| Thư mục dữ liệu Windows | `%LOCALAPPDATA%\OpticalHoloAI\data`, file `optical.db` |
| Tiền tố biến môi trường | `OP_` (`OP_DATA_DIR`, `OP_WEB_DIR`, `OP_PORT`, `OP_MODE`, `OP_ALLOW_LAN`, `OP_PUBLIC_HOSTS`, `OP_SETUP_TOKEN`) |
| Khóa localStorage | `op.` (`op.lang`, `op.theme`, `op.accent`, `op.menu`, `op.nav`) |
| Cookie phiên | `opsid` |
| Gói | `@optical/shared`, `@optical/web`, `@optical/server` |
| Cổng mặc định | 48240 |
| Ảnh Docker | `ghcr.io/sondv18/holo_optical` |

> Đã phát hành thì **không đổi tên kỹ thuật**.

## Giai đoạn 0 — Dựng khung ✅
- Sao chép holo_pharmacy (bỏ node_modules, release, .git, dữ liệu) → đổi tên theo bảng trên.
- Bỏ đơn thuốc, dược sĩ, thuốc kiểm soát. Vai trò Chủ / Quản lý / Kỹ thuật viên đo mắt / Thợ lắp kính /
  Nhân viên bán hàng; đơn vị mặc định Chiếc, Cặp, Miếng, Hộp, Chai, Lọ, Gói, Cái, Bộ, Lần, ml.
- **Xong khi:** typecheck, lint, test, build qua.

## Giai đoạn 1 — Đo mắt + đơn kính → bản 0.1 ✅ (chưa đóng gói / phát hành)
| Màn hình | Ghi chú |
|---|---|
| Hồ sơ khách & đo mắt | danh sách khách, lần đo gần nhất, lịch sử đo (đính chính / hủy), đơn kính, nhắc khám |
| Đơn kính & gia công | danh sách theo trạng thái, trễ hẹn, việc của tôi; báo giá; chi tiết + thao tác theo trạng thái; in phiếu khách / phiếu gia công |
| Đặt tròng NCC | phiếu đặt, nhận tròng |
| Nhắc khám lại | khách đến hạn, ghi kết quả gọi, Excel |
| Lãi đơn kính | lãi từng đơn đã giao, Excel |
| Hàng hóa | loại hàng kính, thương hiệu, mẫu, màu, chất liệu, cỡ gọng, chiết suất, lớp phủ, SPH/CYL, bảo hành |
| Tổng quan / Ca | thống kê gia công; tiền đơn kính trong đối soát ca |
| Cài đặt | hẹn khám lại, nhắc trước, bảo hành gọng / tròng mặc định, cọc tối thiểu |

Dữ liệu mẫu: 3 gọng, 6 tròng 1.56 có sẵn, kính áp tròng 2 lô (1 lô cận hạn), nước ngâm, khăn lau
(mã vạch), kính mát, dịch vụ; 1 NCC tròng; 3 khách (1 khách đến hạn khám lại); 1 đơn Đang lắp,
1 đơn Chờ tròng (tròng 1.67 đặt NCC).

## Giai đoạn 2 — Hoàn thiện (đề xuất)
- Đổi trả đơn kính một phần, đổi gọng sau giao.
- Công nợ nhà cung cấp tròng; đối chiếu phiếu giao NCC.
- Nhắn tin / Zalo nhắc lấy kính, nhắc khám lại (người dùng tự cấu hình).
- Đa chi nhánh, chuyển kho gọng.
- Báo cáo tồn gọng theo thương hiệu, tròng theo độ.

## Giai đoạn 3 — Kết nối (**cần xác minh pháp lý trước**)
- Hóa đơn điện tử; bảo vệ dữ liệu cá nhân về sức khỏe.
