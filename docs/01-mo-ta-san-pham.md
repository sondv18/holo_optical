# 01 · Mô tả sản phẩm — HOLO Optical

Phần mềm quản lý **cửa hàng kính mắt** chạy trên 1 máy Windows (mở bằng trình duyệt) hoặc trên máy chủ
(VPS, Docker). Dựng từ khuôn HOLO POS qua HOLO Pharmacy (lõi lô + hạn dùng).

> **Miễn trừ:** phần mềm **không thay chẩn đoán y khoa**, không kê đơn, không gợi ý độ kính. Kết quả đo
> chỉ là thông số do người có chuyên môn đo hoặc khách mang đến; cửa hàng chịu trách nhiệm về việc đo,
> cắt lắp kính và tuân thủ quy định.

## Người dùng
| Vai trò | Việc chính |
|---|---|
| Chủ cửa hàng | Toàn quyền, cài đặt, người dùng, sao lưu |
| Quản lý | Duyệt giảm giá / cọc thấp / hủy đơn / bảo hành ngoài hạn, báo cáo, kho |
| Kỹ thuật viên đo mắt | Ghi kết quả đo, lập đơn kính, kiểm tra thành phẩm |
| Thợ lắp kính | Nhận việc, báo lắp xong; không lập đơn, không thu tiền |
| Nhân viên bán hàng | Bán hàng, lập đơn kính, thu cọc / thu phần còn lại, giao kính |

## Chức năng bản 0.1
- **Hồ sơ khách & đo mắt:** thông tin khách, lịch sử từng lần đo (SPH, CYL, AXIS, ADD từng mắt, PD, thị lực,
  người đo, nguồn), đính chính có lý do (bản cũ giữ lại), đơn kính của khách, liên hệ nhắc khám.
- **Đơn kính:** báo giá gọng + tròng (tròng có sẵn lọc đúng độ, hoặc tròng đặt nhà cung cấp theo chiết suất,
  lớp phủ) + dịch vụ, giảm giá có lý do, hẹn lấy; chốt đơn thu cọc (trừ kho, tạo phiếu đặt tròng);
  Chờ tròng → Đang lắp → Kiểm tra → Chờ lấy → Đã giao; phân công thợ, kiểm tra sai thông số, lắp lại /
  làm lại tròng, thu phần còn lại, hủy có hoàn cọc, bảo hành gọng / tròng theo đơn; in phiếu khách và
  phiếu gia công.
- **Đặt tròng nhà cung cấp:** danh sách phiếu đặt, nhận tròng ghi giá vốn thực tế.
- **Nhắc khám lại** định kỳ, ghi kết quả gọi, xuất Excel.
- **Lãi từng đơn kính** (giá vốn, chi phí làm lại, bảo hành), xuất Excel.
- **Bán hàng tại quầy** (khuôn POS): mã vạch, kính áp tròng / nước ngâm theo lô FEFO, chặn hết hạn.
- **Kho:** gọng, tròng (chiết suất, lớp phủ, độ), áp tròng theo lô; nhập hàng, kiểm kê, điều chỉnh, trả NCC,
  hủy hàng, tem mã vạch.
- **Kiểm soát chung:** phân quyền + PIN duyệt, nhật ký, chống gửi trùng, đối soát ca (gồm tiền đơn kính),
  tìm kiếm / lọc / xuất Excel, sao lưu & khôi phục, giao diện Việt / Anh.

## Ngoài phạm vi bản 0.1
Đa chi nhánh, đổi trả đơn kính một phần, công nợ nhà cung cấp, nhắn tin tự động, hóa đơn điện tử,
liên thông hồ sơ sức khỏe.
