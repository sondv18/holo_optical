# HOLO Optical

Phần mềm quản lý **cửa hàng kính mắt**: hồ sơ khách và **kết quả đo mắt**, **đơn kính** (gọng + tròng), gia công lắp kính, bảo hành, nhắc khám lại, kho gọng / tròng / kính áp tròng theo lô. Dùng theo một trong hai cách:

- **Cài trên một máy Windows** tại quầy: không cần Internet, dữ liệu nằm trên máy của bạn.
- **Cài lên máy chủ (VPS)**: chủ và nhân viên vào bằng trình duyệt từ bất cứ đâu.

 Phần mềm tự do, giấy phép **GPL-3.0-or-later**, dùng miễn phí, phi thương mại. **Phần mềm không thay chẩn đoán y khoa**: chỉ ghi nhận thông số do người có chuyên môn đo, không kê đơn, không gợi ý độ kính.

## Tính năng chính

- **Hồ sơ khách & đo mắt:** SPH, CYL, AXIS, ADD từng mắt, PD, thị lực, người đo, nguồn; lịch sử từng lần đo, đính chính có lý do (bản cũ giữ lại).
- **Đơn kính:** báo giá gọng + tròng (tròng có sẵn lọc đúng độ, hoặc đặt nhà cung cấp theo chiết suất, lớp phủ), chốt đơn thu cọc, Chờ tròng → Đang lắp → Kiểm tra → Chờ lấy → Đã giao; phân công thợ, kiểm tra sai thông số, làm lại, thu phần còn lại, hủy hoàn cọc, bảo hành gọng / tròng; in phiếu khách và phiếu gia công.
- **Đặt tròng nhà cung cấp**, **nhắc khám lại** định kỳ, **lãi từng đơn kính**; xuất Excel.
- Kho gọng, tròng, kính áp tròng / nước ngâm theo **lô + hạn dùng** (FEFO, chặn hết hạn, cách ly / thu hồi, truy vết lô); nhập hàng, kiểm kê, trả NCC, hủy hàng.
- Giữ từ khuôn HOLO POS: bán tại quầy, quét mã vạch; tiền mặt / chuyển khoản VietQR / thẻ / ghi nợ; ca làm việc + đối soát tiền cuối ca (gồm tiền đơn kính); phân quyền Chủ / Quản lý / Kỹ thuật viên đo mắt / Thợ lắp kính / Nhân viên bán hàng, duyệt PIN; nhật ký; báo cáo; in hóa đơn nhiệt, tem mã vạch; sao lưu tự động; Tiếng Việt / English.

## Cài đặt (người dùng)

Tải tại [trang Releases](https://github.com/sondv18/holo_optical/releases): `OpticalHoloAI-<phiên bản>-Setup.exe` (cài cho người dùng hiện tại, không cần quyền Administrator) hoặc bản `portable.zip` (giải nén và chạy `OpticalHoloAI.exe`). Yêu cầu Windows 10/11 64-bit có Microsoft Edge. Xem [hướng dẫn nhanh](docs/user-guide/HUONG-DAN-NHANH.txt).

## Cài lên máy chủ (VPS)

Một lệnh trên VPS Ubuntu/Debian (Docker + HTTPS tự động):

```bash
curl -fsSL https://raw.githubusercontent.com/sondv18/holo_optical/main/deploy/install.sh -o install.sh
sudo bash install.sh
```

Chi tiết: [Cài HOLO Optical lên máy chủ](docs/user-guide/cai-dat-may-chu-vps.md). Image: `ghcr.io/sondv18/holo_optical`.

## Phát triển

Mã nguồn: https://github.com/sondv18/holo_optical


Yêu cầu: Node.js ≥ 26 (dùng `node:sqlite`), pnpm 10, Windows để build launcher.

```powershell
pnpm install
pnpm test            # kiểm thử (vitest) - gồm nghiệm thu T01–T24 và test kính mắt theo mã BR (chạy với TZ=UTC như CI)
pnpm typecheck
pnpm build           # build web (Vite) + bundle server (esbuild)
pnpm package         # đóng gói release/ (launcher C#, runtime Node, portable zip, Setup.exe nếu có NSIS)
```

Chạy thử khi phát triển: `pnpm --filter @optical/server dev` (cổng 48240, dữ liệu theo `OP_DATA_DIR`) và `pnpm --filter @optical/web dev` (Vite proxy `/api`).

Cấu trúc:

| Thư mục | Nội dung |
|---|---|
| `apps/server` | Fastify + node:sqlite, nghiệp vụ trong `src/application`, HTTP trong `src/http` |
| `apps/web` | React + Vite + Tailwind, màn POS tại `src/pages/pos` |
| `packages/shared` | Tiền tệ số nguyên, VietQR, mã vạch, phân quyền, schema zod dùng chung |
| `launcher` | Launcher C# .NET Framework 4.8 (khay hệ thống, chạy server ẩn, mở Edge `--app`) |
| `installer` | Script NSIS |
| `docs` | Mô tả, đặc tả (mã BR), kế hoạch, ADR, hướng dẫn |

## Giấy phép

Copyright © HOLO Optical contributors. Phát hành theo [GNU GPL v3 hoặc mới hơn](LICENSE). Phần mềm cung cấp "nguyên trạng", không bảo hành. Các thành phần bên thứ ba giữ giấy phép riêng (xem `THIRD_PARTY_LICENSES.txt` trong bản phát hành).

## Miễn trừ trách nhiệm, điều khoản bổ sung, bảo mật

HOLO Optical được cung cấp **nguyên trạng, không có bảo hành**. Tác giả chỉ chịu trách nhiệm về bản phát hành chính thức tại kho mã này; **bản do người khác sửa đổi, đóng gói lại hoặc tải từ nguồn khác thuộc trách nhiệm của người sửa đổi, phân phối**, kể cả lỗi bảo mật do họ gây ra.

- [MIEN-TRU-TRACH-NHIEM.md](MIEN-TRU-TRACH-NHIEM.md): miễn trừ trách nhiệm (tiếng Việt, có tóm tắt tiếng Anh).
- [DIEU-KHOAN-BO-SUNG.md](DIEU-KHOAN-BO-SUNG.md): điều khoản bổ sung theo Điều 7 GPL-3 (bản sửa đổi phải ghi rõ, không dùng tên và thương hiệu HOLO, bồi hoàn).
- [SECURITY.md](SECURITY.md): cơ chế bảo mật và cách báo lỗ hổng (báo riêng, không mở issue công khai).

The additional terms under GPLv3 section 7 in `DIEU-KHOAN-BO-SUNG.md` apply to this program and all modified versions.
