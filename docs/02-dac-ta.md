# 02 · Đặc tả nghiệp vụ và kỹ thuật — HOLO Optical

Tiền lưu **số nguyên đồng**. Thời gian lưu **mili-giây UTC**. Số lượng lưu **milli** theo đơn vị cơ
bản (1 chiếc = `1000`). **Hạn dùng, ngày hẹn khám lại, ngày hết bảo hành** là ngày lịch `YYYY-MM-DD`
theo múi giờ cửa hàng.

**Quy ước thông số mắt:** độ (SPH, CYL, ADD) lưu số nguyên **0,01 diop** (−2,25 D = `-225`), bước 25;
AXIS là số nguyên 1–180; PD lưu **0,1 mm** (63,5 mm = `635`). Hàm thuần ở `packages/shared/src/optical.ts`
(`parsePower`, `formatPower`, `validateEye`, `validatePd`, `lensMatches`, `canTransition`, `minDeposit`,
`addMonthsIso`, `inWarranty`, `orderProfit`).

Giữ mọi bất biến của khuôn: tồn chỉ đổi qua `postMovement` trong `ctx.db.tx()` + audit; API lỗi
`{code,message,details}`; 428 `APPROVAL_REQUIRED` ⇒ hỏi PIN rồi gửi lại với `X-Approval-Token`; ghi tiền
có `Idempotency-Key`; migration chỉ thêm mới.

> **Phần mềm không thay chẩn đoán y khoa.** Kết quả đo chỉ là thông số do người có chuyên môn đo hoặc
> khách mang đến; phần mềm không chẩn đoán, không kê đơn, không gợi ý độ.

## 1. Mô hình dữ liệu
| Migration | Nội dung |
|---|---|
| `0002_lots_optical_catalog` | Lõi lô (`lots`, `lot_balances`, `lot_movements`, `lot_status_events`, `sale_item_lots`, `lot_docs`, `stock_count_lots`); cột hàng kính `optical_kind` (frame/lens/contact/solution/sunglasses/accessory/service/other), `brand`, `model`, `color`, `material`, `frame_size`, `lens_index`, `lens_coating`, `sph_cdpt`, `cyl_cdpt`, `warranty_months` |
| `0003_optical` | `customers.birth_year`; `eye_exams` (lần đo, OD/OS, PD, người đo, nguồn, `status` valid/voided, `supersedes_id`); `glasses_orders` (+ `version`, cọc/đã thu, hẹn lấy, thợ, số lần làm lại, chi phí phát sinh, hạn bảo hành); `glasses_order_items`; `glasses_order_events` (tiến trình); `glasses_payments` (deposit/balance/fee/refund, gắn `shift_id`); `lens_orders` (đặt tròng NCC: initial/remake/warranty); `glasses_warranty_claims`; `recheck_contacts` |

Loại biến động kho thêm `glasses_issue` (trừ kho khi chốt đơn kính), `glasses_return` (hoàn kho khi hủy).
**Bất biến lô:** hàng `track_lots` thì Σ `lot_balances` = `stock_balances`.

Số chứng từ theo ngày: `DO` lần đo, `DK` đơn kính, `DT` phiếu đặt tròng, `TK` thu tiền đơn kính,
`HC` hoàn cọc, `BH` bảo hành.

## 2. Trạng thái đơn kính
`quote` (Báo giá) → `waiting_lens` (Chờ tròng) → `fitting` (Đang lắp) → `checking` (Kiểm tra) →
`ready` (Chờ lấy) → `delivered` (Đã giao); `cancelled` (Đã hủy) từ mọi trạng thái trước khi giao.
Chốt đơn mà mọi tròng có sẵn ⇒ thẳng `fitting`. Kiểm tra không đạt ⇒ về `fitting` (lắp lại) hoặc
`waiting_lens` (làm lại tròng). Bảng chuyển hợp lệ ở `canTransition`.

## 3. Quy tắc nghiệp vụ (mã BR — tên test bắt đầu bằng mã này)
### Lô và hạn dùng (kính áp tròng, nước ngâm)
- **BR-01** Hàng theo lô phải có số lô + hạn dùng khi nhập; không bật/tắt quản lý lô khi đã có giao dịch; điều chỉnh phải chỉ rõ lô.
- **BR-02** Hạn dùng là ngày lịch theo múi giờ cửa hàng; còn dùng được hết ngày ghi trên hạn.
- **BR-03** Chặn bán lô hết hạn; không đủ hàng còn hạn thì từ chối; hủy đơn hoàn về đúng lô.
- **BR-04** Xuất FEFO: hạn gần xuất trước, có thể chia nhiều lô; hóa đơn ghi lô.
- **BR-05** Cảnh báo cận hạn theo số ngày cài đặt.
- **BR-06** Nhập lô: cùng số lô khác hạn bị từ chối; không nhập lô đã hết hạn; phải có NCC, số chứng từ và xác nhận kiểm chứng từ.
- **BR-07** Cách ly / thu hồi lô, trả NCC, hủy hàng có biên bản; kiểm kê theo lô; truy vết lô.

### Hồ sơ khách và kết quả đo
- **BR-08** Hồ sơ khách gồm thông tin liên hệ, năm sinh, lịch sử các lần đo, đơn kính, liên hệ nhắc khám.
- **BR-09** Mỗi lần đo ghi người đo, nguồn (đo tại cửa hàng / đơn kính nơi khác), thời điểm; màn nhập có lời nhắc phần mềm không chẩn đoán.
- **BR-10** Kiểm thông số: độ theo bước 0,25 trong giới hạn `RX_LIMITS`; có CYL thì bắt buộc AXIS 1–180; ADD ≥ 0; PD trong giới hạn; ít nhất một mắt có số liệu. Máy chủ kiểm lại, không tin giao diện.
- **BR-11** Không sửa đè kết quả đo: đính chính bằng bản mới có lý do, bản cũ chuyển `voided` và vẫn hiện trong lịch sử; hủy bản đo phải có lý do.

### Đơn kính
- **BR-12** Đơn có tròng phải gắn một lần đo còn hiệu lực của chính khách; dòng tròng phải chọn mắt; hàng theo lô không vào đơn kính (bán ở màn Bán hàng); hàng trong kho dùng đơn vị cơ sở.
- **BR-13** Tròng có sẵn phải đúng SPH / CYL của mắt tương ứng (`lensMatches`), sai thì `LENS_POWER_MISMATCH`.
- **BR-14** Trạng thái chỉ đi theo bảng chuyển (không giao khi chưa kiểm tra đạt…).
- **BR-15** Chỉ báo giá được sửa (kèm `version` chống ghi đè); đơn đã chốt bị khóa (`ORDER_LOCKED`), điều chỉnh bằng làm lại, bảo hành hoặc hủy.
- **BR-16** Chốt đơn: cọc ≥ `minDepositPct`% tổng đơn, thấp hơn cần quản lý duyệt PIN; chốt thì trừ kho gọng + tròng có sẵn (không đủ tồn thì từ chối).
- **BR-17** Tròng đặt NCC: chốt đơn tự tạo phiếu đặt tròng, đơn ở Chờ tròng; nhận tròng ghi giá vốn thực tế; nhận đủ thì sang Đang lắp.
- **BR-18** Phân công thợ có quyền gia công; thợ chỉ báo lắp xong đơn của mình (quản lý được làm thay).
- **BR-19** Kiểm tra thành phẩm: người kiểm tra khác người lắp (riêng Chủ cửa hàng được tự kiểm tra, cho cửa hàng một người); không đạt phải có lý do; lắp lại hoặc làm lại tròng (tròng hỏng cộng vào chi phí đơn, tạo phiếu đặt tròng `remake` nếu là tròng đặt).
- **BR-20** Bảo hành gọng / tròng tính từ ngày giao theo số tháng của hàng hoặc mặc định cài đặt; trong hạn miễn phí; ngoài hạn mà miễn phí cần quyền `glasses.warranty`; chi phí bảo hành trừ vào lãi đơn.
- **BR-21** Giao kính: thu đúng phần còn lại (`BALANCE_MISMATCH` nếu lệch); ghi hạn bảo hành.
- **BR-22** Lãi đơn = tổng đơn − giá vốn hàng đã xuất − chi phí làm lại − chi phí bảo hành + phí bảo hành thu khách.
- **BR-23** Hủy đơn đã chốt cần quyền `glasses.cancel` (hoặc duyệt) + lý do; gọng và tròng chưa lắp hoàn kho, tròng đã lắp không hoàn; hoàn cọc ≤ số đã thu.
- **BR-24** Nhắc khám lại: hạn = ngày đo + `recheckMonths`; hiện khi còn ≤ `recheckLeadDays` ngày hoặc quá hạn; có lần đo mới hơn hoặc đã hẹn / từ chối thì thôi nhắc. Chỉ là lịch nhắc, không thay chỉ định chuyên môn.

### Kiểm soát chung
- **BR-25** Giảm giá phải có lý do và trong hạn mức vai trò, vượt thì duyệt PIN.
- **BR-26** Chống gửi trùng: chốt đơn, thu tiền, giao, hủy, bảo hành, ghi đo dùng `Idempotency-Key`; gửi lại trả kết quả cũ.
- **BR-27** Tiền đơn kính (cọc, thu, phí, hoàn) gắn ca đang mở và vào đối soát tiền mặt cuối ca.
- **BR-28** Phân quyền: Chủ, Quản lý, Kỹ thuật viên đo mắt (ghi kết quả đo, lập đơn), Thợ lắp kính (gia công, không lập đơn, không thu tiền), Nhân viên bán hàng (lập đơn, thu tiền, không ghi kết quả đo, không gia công).
- **BR-29** Lưu vết: mọi thao tác đơn kính ghi vào tiến trình đơn + nhật ký (người, thời điểm, lý do, người duyệt).
- **BR-30** Tìm đơn theo mã / tên / SĐT, lọc trạng thái, trễ hẹn, việc của tôi; xuất Excel đơn kính, nhắc khám lại, lãi đơn kính.

## 4. API chính (`/api/v1`)
`/customers/:id/profile`, `/customers/:id/exams`, `POST /exams`, `/exams/:id/void`,
`/glasses` (GET lọc + `format=xlsx`, POST), `/glasses/summary`, `/glasses/technicians`,
`/glasses/:id` (GET/PUT), `/glasses/:id/{confirm,payments,assign,fitted,qc,deliver,cancel,warranty,print}`,
`/lens-orders`, `/lens-orders/:id/receive`, `/rechecks` (+ xlsx), `/rechecks/contacts`,
`/reports/glasses-profit`.
