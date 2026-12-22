// SPDX-License-Identifier: GPL-3.0-or-later
// Bản dịch tiếng Anh của module Hướng dẫn. Khóa = câu tiếng Việt gốc (như packages/shared/src/i18n/en).
// Để riêng trong module để chép sang app HOLO khác chỉ cần chép cả thư mục onboarding/
const en: Record<string, string> = {
  // Giao diện chung
  'Hướng dẫn': 'Guide',
  'Hướng dẫn màn này': 'Guide for this screen',
  'Có gì mới': "What's new",
  'Tiếp': 'Next',
  'Trước': 'Back',
  'Xong': 'Done',
  'Đóng': 'Close',
  'Bước {current}/{total}': 'Step {current}/{total}',
  'Xem': 'Start',
  'Xem lại': 'Replay',
  'Đã xem': 'Viewed',
  'Có cập nhật': 'Updated',
  'Mới': 'New',
  'Tất cả hướng dẫn': 'All guides',
  'Hướng dẫn từng bước': 'Step-by-step guides',
  'Bấm "Xem" để được chỉ từng bước ngay trên màn hình. Chỉ liệt kê các màn tài khoản của bạn được dùng.':
    'Click "Start" for an on-screen walkthrough. Only screens your account can use are listed.',
  'Hiện lại hướng dẫn cho người mới': 'Show beginner guides again',
  'Đã bật lại hướng dẫn cho người mới.': 'Beginner guides are back on.',
  'Bật hướng dẫn và mẹo trên màn hình': 'Show on-screen guides and tips',
  'Tắt thì không tự hiện hướng dẫn, ẩn nút ❓ và danh sách việc cần làm. Lưu riêng trên máy này cho tài khoản của bạn.':
    'When off, guides no longer start on their own and the ❓ button and to-do list are hidden. Saved on this device for your account.',
  'Hướng dẫn đang tắt. Bật lại để dùng nút ❓ và danh sách việc cần làm.': 'Guides are turned off. Turn them on to use the ❓ button and the to-do list.',
  'Hướng dẫn đã bị tắt khi đóng gói phần mềm.': 'Guides were disabled when this build was made.',
  'Hướng dẫn nhanh (văn bản)': 'Quick guide (text)',
  'Bản hướng dẫn dạng chữ hiện có bằng tiếng Việt.': 'The text guide is currently available in Vietnamese only.',
  'Không mở được hướng dẫn trên màn này.': 'Could not open the guide on this screen.',
  'Màn này chưa có hướng dẫn từng bước. Xem tất cả hướng dẫn?': 'This screen has no walkthrough yet. See all guides?',
  // Checklist
  'Việc cần làm để bắt đầu': 'Getting started',
  'Bấm một việc để được hướng dẫn từng bước.': 'Click a task for a step-by-step walkthrough.',
  '{done}/{total} việc': '{done}/{total} tasks',
  'Thu gọn': 'Collapse',
  'Mở rộng': 'Expand',
  'Ẩn': 'Hide',
  'Hiện danh sách việc cần làm': 'Show the to-do list',
  'Đã ẩn danh sách việc cần làm. Mở lại ở trang Hướng dẫn.': 'To-do list hidden. Reopen it from the Guide page.',
  'Tuyệt vời! Bạn đã hoàn thành các bước bắt đầu.': 'Great! You have finished getting started.',
  'Điền thông tin cửa hàng': 'Fill in store details',
  'Thêm gọng, tròng đầu tiên': 'Add your first frames and lenses',
  'Nhập hàng vào kho': 'Receive stock',
  'Ghi kết quả đo cho khách': 'Record an eye measurement',
  'Lập đơn kính đầu tiên': 'Create your first glasses order',
  'Xem báo cáo': 'View reports',
  // Tour: Chào mừng
  'Chào mừng đến HOLO Optical': 'Welcome to HOLO Optical',
  'Làm quen menu, màn bán hàng và danh sách việc cần làm.': 'Get to know the menu, the sales screen and the to-do list.',
  'Hướng dẫn sẽ đi lần lượt qua các màn chính của cửa hàng kính. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.':
    'The guide walks through the main screens of your optical store. Click "Next" to continue or "Skip" to stop; reopen and continue any time from the Guide menu.',
  'Menu chính': 'Main menu',
  'Các màn được chia theo nhóm: Bán hàng, Đo mắt & đơn kính, Hàng hóa & kho, Quản trị. Bạn chỉ thấy các màn mà tài khoản được phép dùng.':
    'Screens are grouped into Sales, Eye tests & glasses, Products & inventory and Administration. You only see the screens your account may use.',
  'Màn bán hàng (F1)': 'Sales screen (F1)',
  'Bấm đây hoặc phím F1 ở bất kỳ đâu để bán lẻ gọng, kính mát, kính áp tròng, phụ kiện.':
    'Click here or press F1 anywhere to sell frames, sunglasses, contact lenses and accessories.',
  'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu cửa hàng). Bấm một việc để được hướng dẫn từng bước.':
    'Six tasks that tick themselves off as you complete them (based on your store data). Click a task for a step-by-step walkthrough.',
  'Cần trợ giúp?': 'Need help?',
  'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.':
    'The ❓ button in the corner opens the guide from the current screen to the end, or for this screen only. The Guide page in the menu lets you replay everything or continue where you left off.',
  // Tour: Cài đặt cửa hàng
  'Cài đặt cửa hàng': 'Store settings',
  'Thông tin in trên phiếu, mức cọc, hẹn khám lại, bảo hành.': 'Printed store details, deposit, re-check reminders, warranty.',
  'Thông tin cửa hàng': 'Store details',
  'Điền số điện thoại, địa chỉ và lời chào cuối hóa đơn. Các thông tin này được in trên hóa đơn và phiếu đơn kính.':
    'Enter the phone number, address and receipt footer. These are printed on receipts and glasses order slips.',
  'Đơn kính, bảo hành, nhắc khám lại': 'Glasses orders, warranty, re-check reminders',
  'Đặt mức cọc tối thiểu khi chốt đơn, số tháng hẹn khám lại, thời hạn bảo hành gọng và tròng.':
    'Set the minimum deposit when confirming an order, the re-check interval in months, and frame and lens warranty periods.',
  'Lưu cài đặt': 'Save settings',
  'Bấm "Lưu cài đặt" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.':
    'Click "Save settings" after editing. This task is ticked off once a phone number or address is set.',
  // Tour: Gọng, tròng & hàng hóa
  'Gọng, tròng & hàng hóa': 'Frames, lenses & products',
  'Thêm gọng, tròng theo độ, kính áp tròng, phụ kiện, dịch vụ; nhập từ Excel.':
    'Add frames, lenses by power, contact lenses, accessories and services; import from Excel.',
  'Sản phẩm, danh mục, đơn vị': 'Products, categories, units',
  'Ba thẻ để quản lý danh sách hàng (gọng, tròng, kính áp tròng, kính mát, phụ kiện, dịch vụ), nhóm hàng và đơn vị tính.':
    'Three tabs to manage products (frames, lenses, contact lenses, sunglasses, accessories, services), categories and units.',
  'Tìm và lọc': 'Search and filter',
  'Gõ tên, mã hàng hoặc quét mã vạch; lọc theo danh mục, đang bán hoặc ngừng bán.':
    'Type a name or SKU or scan a barcode; filter by category, active or inactive.',
  'Nhập nhiều hàng từ Excel': 'Import many products from Excel',
  'Tải file mẫu, điền danh sách gọng, tròng, xem trước rồi nhập một lần.':
    'Download the template, fill in your frames and lenses, preview, then import in one go.',
  'Thêm sản phẩm': 'Add product',
  'Bấm "Thêm sản phẩm" để mở form. Hướng dẫn sẽ tự đi tiếp khi form hiện ra.':
    'Click "Add product" to open the form. The guide continues when the form appears.',
  'Thông tin sản phẩm': 'Product details',
  'Nhập tên, loại hàng (gọng, tròng, kính áp tròng...), giá vốn, giá bán. Tròng có sẵn khai báo theo độ; kính áp tròng, nước ngâm quản lý theo lô và hạn dùng. Bấm Lưu khi xong.':
    'Enter the name, type (frame, lens, contact lens...), cost and price. Stock lenses are set up by power; contact lenses and solutions are tracked by lot and expiry. Click Save when done.',
  // Tour: Nhập hàng & kho
  'Nhập hàng & kho': 'Receiving & stock',
  'Phiếu nhập gọng, tròng, kính áp tròng (theo lô); xem tồn kho.': 'Receipts for frames, lenses and contact lenses (by lot); view stock.',
  'Tạo phiếu nhập': 'Create a receipt',
  'Mỗi lần nhập hàng từ nhà cung cấp tạo một phiếu: chọn hàng, số lượng, giá nhập; kính áp tròng và nước ngâm ghi thêm số lô, hạn dùng.':
    'Create a receipt for each delivery: pick products, quantities and cost; contact lenses and solutions also need a lot number and expiry date.',
  'Xác nhận nhập kho': 'Confirm receipt',
  'Đối chiếu chứng từ với hàng thực nhận rồi bấm "Xác nhận nhập kho". Phiếu đã nhập kho không sửa được, chỉ hủy (tồn kho được trả lại).':
    'Check the paperwork against the goods received, then click "Confirm receipt". Confirmed receipts cannot be edited, only voided (stock is reversed).',
  'Tồn kho': 'Stock',
  'Số mặt hàng, giá trị tồn theo giá vốn và số hàng đã hết.': 'Number of items, stock value at cost and items out of stock.',
  'Hàng sắp hết': 'Running low',
  'Đánh dấu "Chỉ hàng hết / âm" để biết cần nhập gì. Bấm vào một dòng để xem thẻ kho (lịch sử nhập, xuất).':
    'Tick "Out of stock / negative only" to see what to reorder. Click a row for its stock card (in/out history).',
  // Tour: Hồ sơ khách & đo mắt
  'Hồ sơ khách & đo mắt': 'Customers & eye tests',
  'Thêm khách, ghi kết quả đo, xem lịch sử đo và đơn kính của khách.':
    'Add customers, record measurements, view measurement history and glasses orders.',
  'Thêm khách': 'Add customer',
  'Khách mới: nhập tên, số điện thoại, năm sinh. Khách cũ: tìm theo tên hoặc số điện thoại ở ô bên dưới.':
    'New customer: enter name, phone and birth year. Returning customer: search by name or phone below.',
  'Mở hồ sơ khách': 'Open a customer profile',
  'Bấm vào một khách để xem hồ sơ. Hướng dẫn sẽ tự đi tiếp khi hồ sơ hiện ra.':
    'Click a customer to view the profile. The guide continues when the profile appears.',
  'Lần đo gần nhất': 'Latest measurement',
  'Độ mới nhất của hai mắt (SPH, CYL, AXIS, ADD, PD) và ngày hẹn khám lại. Bấm "Lập đơn kính" để làm kính theo lần đo này.':
    'The latest values for both eyes (SPH, CYL, AXIS, ADD, PD) and the re-check date. Click "Create glasses order" to make glasses from this measurement.',
  'Ghi kết quả đo': 'Record measurement',
  'Ghi thông số do người có chuyên môn đo tại cửa hàng hoặc đơn kính khách mang tới. Phần mềm chỉ ghi nhận, không chẩn đoán, không gợi ý độ.':
    'Record values measured by a qualified person in store or from a prescription the customer brings. The software only records; it does not diagnose or suggest powers.',
  'Lịch sử đo': 'Measurement history',
  'Mọi lần đo được giữ lại. Sai thì "Đính chính" (tạo bản mới kèm lý do) hoặc hủy bản đo, không sửa đè số cũ.':
    'Every measurement is kept. To fix a mistake use "Correct" (a new record with a reason) or void it; old values are never overwritten.',
  // Tour: Đơn kính & gia công
  'Đơn kính & gia công': 'Glasses orders & workshop',
  'Lập đơn gọng + tròng, thu cọc, theo dõi chờ tròng, lắp, kiểm tra, giao kính.':
    'Create frame + lens orders, take deposits, track waiting for lenses, fitting, checking and delivery.',
  'Lập đơn kính': 'Create glasses order',
  'Chọn khách, lần đo, gọng và tròng cho từng mắt. Đơn bắt đầu là báo giá; khách đồng ý thì "Chốt đơn, thu cọc". Tròng chưa có sẵn sẽ tự tạo phiếu đặt tròng nhà cung cấp.':
    'Pick the customer, measurement, frame and a lens for each eye. An order starts as a quote; when the customer agrees, "Confirm & take deposit". Lenses not in stock create a supplier lens order automatically.',
  'Đơn đang ở đâu': 'Where orders are',
  'Số đơn chờ tròng, đang lắp, chờ kiểm tra, chờ khách lấy và số đơn trễ hẹn (báo đỏ).':
    'Orders waiting for lenses, being fitted, awaiting check, ready for pickup, and overdue orders (in red).',
  'Lọc đơn': 'Filter orders',
  'Lọc theo trạng thái, tìm theo mã đơn, tên hoặc số điện thoại khách; chỉ xem đơn trễ hẹn. Thợ lắp chọn "Việc của tôi" để thấy đơn được giao.':
    'Filter by status, search by order number, customer name or phone; show overdue only. Fitters tick "My jobs" to see orders assigned to them.',
  'Mở một đơn': 'Open an order',
  'Bấm vào một đơn để xem chi tiết. Hướng dẫn sẽ tự đi tiếp khi đơn mở ra.':
    'Click an order to see its details. The guide continues when the order opens.',
  'Việc tiếp theo của đơn': 'Next steps for the order',
  'Các nút đổi theo trạng thái: in phiếu cho khách, phiếu gia công cho thợ (không hiện giá), phân công thợ, báo lắp xong, kiểm tra thành phẩm, giao kính và thu đủ tiền, bảo hành.':
    'Buttons change with the status: print the customer slip, the workshop slip (no prices), assign a fitter, mark fitted, quality check, deliver and collect the balance, warranty.',
  'Tiến trình': 'Progress',
  'Ai làm gì, lúc nào: chốt đơn, nhận tròng, lắp, kiểm tra, giao. Thao tác cần duyệt có ghi tên người duyệt.':
    'Who did what and when: confirmed, lenses received, fitted, checked, delivered. Approved actions show the approver.',
  // Tour: Bán hàng
  'Bán hàng': 'Sales',
  'Bán lẻ gọng, kính mát, kính áp tròng theo lô; thanh toán và in lại.':
    'Sell frames, sunglasses and contact lenses by lot; take payment and reprint.',
  'Mở ca trước khi bán': 'Open a shift before selling',
  'Nhập tiền mặt đang có trong két rồi bấm "Mở ca". Hướng dẫn sẽ tự đi tiếp khi ca đã mở.':
    'Enter the cash in the drawer and click "Open shift". The guide continues once the shift is open.',
  'Tìm hàng (F3)': 'Find products (F3)',
  'Quét mã vạch hoặc gõ tên, mã hàng rồi Enter để thêm vào đơn. Phím F3 đưa con trỏ về ô này.':
    'Scan a barcode or type a name or SKU and press Enter to add it. F3 moves the cursor back here.',
  'Nhiều đơn cùng lúc (F2)': 'Several orders at once (F2)',
  'Mỗi tab là một đơn đang bán dở. F2 tạo đơn mới, Ctrl+Tab chuyển đơn: khách chưa trả xong vẫn phục vụ được khách khác.':
    'Each tab is an open order. F2 starts a new one, Ctrl+Tab switches: serve another customer while one is still paying.',
  'Đơn hàng': 'Order',
  'Kính áp tròng, nước ngâm tự lấy lô hạn gần trước và chặn lô đã hết hạn. Sửa số lượng bằng +/-, bấm vào đơn giá để giảm giá dòng.':
    'Contact lenses and solutions take the earliest-expiring lot first and block expired lots. Change quantities with +/-, click the unit price to discount a line.',
  'Chọn khách (F4)': 'Pick a customer (F4)',
  'Gắn khách để theo dõi lịch sử mua hoặc ghi nợ. Không chọn = khách lẻ.':
    'Attach a customer to track purchases or sell on credit. None = walk-in customer.',
  'Tổng tiền và giảm giá đơn (F8)': 'Total and order discount (F8)',
  'Kiểm tra số tiền khách cần trả. F8 giảm giá cả đơn; vượt hạn mức sẽ cần quản lý nhập PIN.':
    'Check the amount due. F8 discounts the whole order; going over the limit needs a manager PIN.',
  'Thanh toán (F9)': 'Pay (F9)',
  'Tiền mặt (tự tính tiền thừa), chuyển khoản VietQR, thẻ, kết hợp hoặc ghi nợ.':
    'Cash (change calculated), VietQR bank transfer, card, split or on credit.',
  'In lại đơn trước (F10)': 'Reprint last receipt (F10)',
  'Khách cần thêm một bản hóa đơn? Bấm đây hoặc F10.': 'Customer needs another copy? Click here or press F10.',
  'Phím tắt': 'Shortcuts',
  'Các phím tắt luôn hiện ở đây. Thuộc vài phím là bán nhanh hơn nhiều.':
    'Shortcuts are always shown here. Learning a few makes selling much faster.',
  // Tour: Nhắc khám lại
  'Nhắc khám lại': 'Re-check reminders',
  'Khách đến hạn khám lại, ghi kết quả liên hệ, xuất Excel.': 'Customers due for a re-check, contact results, Excel export.',
  'Khách đến hạn khám lại': 'Customers due for a re-check',
  'Danh sách khách có hẹn khám lại sắp tới hoặc đã quá hạn. Gọi cho khách rồi ghi kết quả: không nghe máy, đã hẹn khám, từ chối.':
    'Customers whose re-check is coming up or overdue. Call them and record the result: no answer, booked, declined.',
  'Xuất Excel': 'Export to Excel',
  'Tải danh sách về máy để chia việc gọi điện hoặc nhắn tin.': 'Download the list to share out calls or messages.',
  // Tour: Lô & hạn dùng
  'Lô và hạn dùng': 'Lots and expiry',
  'Lô & hạn dùng': 'Lots & expiry',
  'Kính áp tròng, nước ngâm: lô hết hạn, cận hạn, cách ly / thu hồi.': 'Contact lenses and solutions: expired, near-expiry, quarantined / recalled lots.',
  'Lô cần xử lý': 'Lots needing action',
  'Số lô hết hạn còn tồn (không bán được, cần trả nhà cung cấp hoặc hủy), lô cận hạn và lô đang cách ly / thu hồi.':
    'Expired lots still in stock (cannot be sold; return to supplier or dispose), near-expiry lots and quarantined / recalled lots.',
  'Lọc lô': 'Filter lots',
  'Xem lô cần chú ý, cận hạn, hết hạn hoặc tất cả lô còn tồn; tìm theo tên hàng hoặc số lô.':
    'Show lots needing attention, near expiry, expired or all lots in stock; search by product name or lot number.',
  'Chi tiết lô': 'Lot details',
  'Bấm vào một lô để xem lô nhập từ phiếu nào, đã bán ở hóa đơn nào; cách ly, thu hồi, trả nhà cung cấp hoặc lập biên bản hủy (cần quyền tương ứng).':
    'Click a lot to see which receipt it came from and which sales used it; quarantine, recall, return to supplier or dispose (with the right permission).',
  'Xuất Excel tồn theo lô': 'Export stock by lot',
  'Tải danh sách lô đang lọc về máy.': 'Download the filtered lot list.',
  // Tour: Báo cáo
  'Báo cáo': 'Reports',
  'Doanh thu, lãi gộp, công nợ, đơn hủy; xuất Excel.': 'Revenue, gross profit, receivables, voided sales; Excel export.',
  'Các loại báo cáo': 'Report types',
  'Doanh thu và lãi gộp, công nợ khách hàng, đơn hủy. Lãi từng đơn kính xem ở mục "Lãi đơn kính".':
    'Revenue and gross profit, customer receivables, voided sales. Profit per glasses order is under "Glasses order profit".',
  'Khoảng ngày và cách nhóm': 'Date range and grouping',
  'Chọn hôm nay, tuần, tháng hoặc khoảng tùy ý; nhóm theo ngày, sản phẩm, danh mục, nhân viên hoặc hình thức thanh toán.':
    'Choose today, this week, this month or a custom range; group by day, product, category, staff or payment method.',
  'Số liệu tổng': 'Totals',
  'Doanh thu thuần, lãi gộp, bán ghi nợ và đơn hủy trong khoảng đã chọn.': 'Net revenue, gross profit, credit sales and voided sales in the selected range.',
  'Xuất Excel / CSV': 'Export Excel / CSV',
  'Tải báo cáo về máy để gửi kế toán hoặc lưu trữ.': 'Download reports for your accountant or records.',
  // Tour: In hóa đơn
  'In hóa đơn': 'Receipt printing',
  'Khổ giấy, in im lặng, in lại hóa đơn đã bán.': 'Paper size, silent printing, reprinting past receipts.',
  'Cài đặt in': 'Print settings',
  'Chọn khổ giấy 80 mm hoặc 58 mm. Bật "In im lặng" để in thẳng ra máy in mặc định, không hiện hộp thoại.':
    'Choose 80 mm or 58 mm paper. Turn on "Silent printing" to print straight to the default printer without a dialog.',
  'In lại hóa đơn đã bán': 'Reprint a past receipt',
  'Bấm vào một đơn để xem chi tiết và in lại. Ở màn bán hàng, F10 in lại đơn vừa bán. Phiếu đơn kính in ở màn chi tiết đơn kính.':
    'Click a sale to view and reprint it. On the sales screen, F10 reprints the last receipt. Glasses order slips are printed from the order details.',
  // Tour: Lập đơn kính, Đặt tròng, Lãi đơn kính, Khách hàng
  'Khách hàng và công nợ': 'Customers and debts',
  'Khách hàng': 'Customers',
  'Tìm khách, xem sổ công nợ và lịch sử mua, thu nợ, thêm khách mới.':
    'Find customers, view the debt ledger and purchase history, collect debts, add new customers.',
  'Tìm khách': 'Find a customer',
  'Gõ tên, số điện thoại hoặc mã khách (không cần dấu). Đánh dấu "Chỉ khách đang nợ" để xem ai còn nợ.':
    'Type a name, phone number or customer code (accents optional). Tick "Only customers with debt" to see who still owes.',
  'Danh sách khách': 'Customer list',
  'Mỗi dòng có nhóm giá, hạn mức nợ và số đang nợ. Bấm một khách để xem chi tiết; hướng dẫn tự đi tiếp khi chi tiết mở ra.':
    'Each row shows the price group, credit limit and current debt. Click a customer to see details; the guide moves on when they open.',
  'Sổ công nợ và thu nợ': 'Debt ledger and collection',
  'Số đang nợ, hạn mức, sổ công nợ từng lần phát sinh và lịch sử mua hàng. Khách trả nợ thì bấm "Thu nợ" và in phiếu thu.':
    'Current debt, credit limit, every ledger entry and the purchase history. When the customer pays, click "Collect debt" and print the receipt.',
  'Tên, số điện thoại, địa chỉ, nhóm giá; quản lý đặt được hạn mức nợ và nợ đầu kỳ. Khách đo mắt, cắt kính dùng chung danh sách này.':
    'Name, phone, address, price group; managers can set a credit limit and opening debt. Eye-exam and glasses customers share this list.',
  'Chọn khách và lần đo, thêm gọng, tròng từng mắt, dịch vụ; giảm giá, hẹn lấy, lưu báo giá.':
    'Pick the customer and eye exam, add a frame, a lens per eye and services; discount, pickup time, save the quote.',
  'Khách và kết quả đo': 'Customer and exam result',
  'Tìm khách theo tên hoặc số điện thoại, rồi chọn lần đo còn hiệu lực để lấy độ cầu, độ loạn, trục, PD. Khách chưa đo thì ghi kết quả đo ở màn Hồ sơ khách & đo mắt trước.':
    'Find the customer by name or phone, then pick a valid exam to use its sphere, cylinder, axis and PD. If the customer has no exam yet, record one on the Customers & eye tests screen first.',
  'Gọng, tròng, dịch vụ': 'Frames, lenses, services',
  'Thêm gọng, tròng cho từng mắt (phải / trái) và dịch vụ như cắt mài. Tròng không có sẵn trong kho thì chọn nhà cung cấp: khi chốt đơn phần mềm tự tạo phiếu đặt tròng.':
    'Add a frame, a lens for each eye (right / left) and services such as edging. For lenses not in stock, choose a supplier: a lens order is created automatically when the order is confirmed.',
  'Tiền và hẹn lấy': 'Amount and pickup',
  'Giảm giá (ghi lý do), ngày giờ hẹn lấy kính và ghi chú. Tạm tính và tổng đơn cập nhật ngay.':
    'Discount (with a reason), pickup date and time, and a note. Subtotal and order total update immediately.',
  'Lưu báo giá': 'Save quote',
  'Đơn lưu dưới dạng báo giá, chưa trừ kho. Khách đồng ý thì mở đơn và bấm "Chốt đơn, thu cọc".':
    'The order is saved as a quote and does not touch stock yet. When the customer agrees, open the order and click "Confirm, take deposit".',
  'Đặt tròng nhà cung cấp': 'Supplier lens orders',
  'Đặt tròng NCC': 'Lens orders',
  'Theo dõi phiếu đặt tròng theo đơn kính, nhận tròng và ghi giá vốn thực tế.':
    'Track lens orders per glasses order, receive lenses and record the actual cost.',
  'Phiếu đặt tròng': 'Lens orders',
  'Mỗi tròng phải đặt riêng (độ đặc biệt, đa tròng...) có một phiếu, tự tạo khi chốt đơn kính hoặc khi làm lại, bảo hành. Lọc đang chờ, đã nhận, đã hủy.':
    'Each lens that must be ordered (special powers, progressives...) has its own order, created automatically when a glasses order is confirmed or remade, or under warranty. Filter waiting, received, cancelled.',
  'Danh sách tròng đang chờ': 'Lenses on order',
  'Đơn kính, khách, thông số tròng, nhà cung cấp, ngày đặt. Bấm mã đơn để mở đơn kính tương ứng.':
    'Glasses order, customer, lens power, supplier, order date. Click the order number to open the glasses order.',
  'Nhận tròng': 'Receive lens',
  'Tròng về thì bấm "Nhận tròng", nhập giá vốn thực tế và số phiếu giao của nhà cung cấp. Đơn kính chuyển sang chờ lắp.':
    'When the lens arrives, click "Receive lens" and enter the actual cost and the supplier\'s delivery note number. The glasses order moves on to fitting.',
  'Lãi từng đơn kính': 'Profit per glasses order',
  'Lãi đơn kính': 'Glasses profit',
  'Doanh thu, giá vốn gọng tròng và chi phí làm lại của từng đơn đã giao; xuất Excel.':
    'Revenue, frame and lens cost and remake costs for each delivered order; Excel export.',
  'Chọn khoảng ngày': 'Choose a date range',
  'Tính theo ngày giao kính. Mặc định từ đầu tháng tới hôm nay.':
    'Based on the delivery date. Defaults to the start of the month until today.',
  'Tổng trong kỳ': 'Period totals',
  'Số đơn đã giao và số lần làm lại, doanh thu, giá vốn + chi phí (gọng, tròng, làm lại, bảo hành) và lãi.':
    'Orders delivered and remakes, revenue, cost + expenses (frames, lenses, remakes, warranty) and profit.',
  'Lãi từng đơn': 'Profit per order',
  'Đơn lãi âm hiện đỏ, thường do làm lại tròng. Bấm một đơn để mở chi tiết và xem tiến trình.':
    'Orders with a loss show in red, usually because a lens was remade. Click an order to open its details and history.',
  'Tải bảng lãi từng đơn về máy để đối chiếu hoặc gửi kế toán.':
    'Download the profit table to check it or send it to your accountant.',
  // Hành trình
  'Hướng dẫn đầy đủ': 'Complete walkthrough',
  'Đi lần lượt qua các màn chính, từ cài đặt cửa hàng, nhập gọng, tròng tới đo mắt, lập đơn kính, giao kính và xem báo cáo.':
    'Goes through the main screens in order, from store settings and receiving frames and lenses to eye tests, glasses orders, delivery and reports.',
  'Tổng quan': 'Overview',
  'Tiếp: {screen} →': 'Next: {screen} →',
  'Màn {screen}/{screens} · Bước {current}/{total}': 'Screen {screen}/{screens} · Step {current}/{total}',
  'Bỏ qua': 'Skip',
  'Dừng hướng dẫn': 'Stop the guide',
  'Xem toàn bộ từ đầu': 'Start from the beginning',
  'Tiếp tục từ chỗ dừng': 'Continue where you left off',
  'Đang dừng ở: {screen}': 'Stopped at: {screen}',
  'Từ màn này đến hết': 'From this screen to the end',
  'Chỉ màn này': 'This screen only',
  'Hướng dẫn theo từng màn': 'Guides by screen',
  'Xem lại một màn riêng lẻ.': 'Replay a single screen.',
  'Chạy liền mạch qua {n} màn; màn tài khoản của bạn không dùng sẽ tự bỏ qua.': 'Runs through {n} screens in one go; screens your account cannot use are skipped.',
};

export default en;
