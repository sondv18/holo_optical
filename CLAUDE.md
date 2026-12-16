# HOLO Optical — ghi chú cho Claude

- Phần mềm quản lý **cửa hàng kính mắt**. Đặc tả nghiệp vụ & mã quy tắc (BR) ở `docs/02-dac-ta.md`; mô tả ở
  `docs/01-mo-ta-san-pham.md`; tên kỹ thuật & giai đoạn ở `docs/03-ke-hoach.md`.
- Dựng từ khuôn HOLO Pharmacy (`D:/ai_code/holo_pharmacy`, chỉ đọc) → khuôn gốc `D:/ai_code/content_holoai/docs/KHUON-DU-AN.md`.
  Monorepo pnpm: `apps/server` (Fastify 5 + node:sqlite), `apps/web` (React 19 + Vite + Tailwind 4),
  `packages/shared` (`@optical/shared`: zod, quyền, i18n, hàm thuần), `launcher` (C#), `installer` (NSIS).
- **Nghiệp vụ kính:** hàm thuần `packages/shared/src/optical.ts` (độ, PD, trạng thái, cọc, bảo hành, lãi),
  schema `optical-contracts.ts`; lõi `apps/server/src/application/optical.ts`; route `http/optical-routes.ts`;
  bảng ở migration `0003_optical`. Màn web `pages/Eyecare.tsx`, `pages/Glasses.tsx`, `print/PrintGlasses.tsx`.
- Quy ước độ: số nguyên 0,01 diop (−2,25 = `-225`), bước 25; AXIS 1–180; PD 0,1 mm (63,5 = `635`).
- **Không thay chẩn đoán y khoa**: không kê đơn, không gợi ý độ; kết quả đo không sửa đè (đính chính = bản mới + lý do).
- **Lõi lô + hạn dùng** (kính áp tròng, nước ngâm): `packages/shared/src/lot.ts`, `application/stock.ts`
  (`postMovement` nhận `lotId`, `reconcileLots`), `application/lots.ts`. Bất biến: hàng `track_lots`
  thì Σ `lot_balances` = `stock_balances`. Hàng theo lô không vào đơn kính.
- Tên kỹ thuật `OpticalHoloAI`; tiền tố biến `OP_`; cổng 48240; localStorage `op.`; cookie `opsid`; DB `optical.db`.
- Node portable trên máy dev: `export PATH="/d/ai_code/pos_local/.tools/node:$PATH"` (dùng `pnpm exec`, không npx).
- Trước khi commit: `pnpm typecheck && pnpm lint && TZ=UTC pnpm test && pnpm build` (test không được dựa vào
  múi giờ máy). Test đặt tên theo mã BR trong `tests/optical.test.ts` và `tests/lots.test.ts`;
  `tests/i18n.test.ts` đòi mọi `t('...')` có bản dịch (`node scripts/i18n.mjs missing`, thêm vào
  `packages/shared/src/i18n/en/glasses.ts`).
- Bất biến khuôn: tiền số nguyên đồng; số lượng milli; thời gian ms UTC; ghi trong `tx()` + audit;
  migration chỉ thêm mới; lỗi `{code,message,details}`; 428 APPROVAL_REQUIRED ⇒ PIN + `X-Approval-Token`;
  ghi tiền có `Idempotency-Key`.
- Không font-weight 800 (dùng 700). Không nhúng khóa / mật khẩu mặc định. Dữ liệu thử ở `.devdata/` (gitignore).
- Giấy phép & miễn trừ bắt buộc: MIEN-TRU-TRACH-NHIEM / DIEU-KHOAN-BO-SUNG / SECURITY + ô đồng ý Thiết lập lần đầu.
