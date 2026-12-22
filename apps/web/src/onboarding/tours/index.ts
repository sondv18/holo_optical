// SPDX-License-Identifier: GPL-3.0-or-later
// Nội dung các tour của HOLO Optical. Chỉ là dữ liệu: câu tiếng Việt gốc (dịch ở ../i18n.en.ts) + tên data-tour.
// Thêm tour mới: viết một TourDef, thêm vào TOURS, gắn data-tour="..." vào JSX của màn tương ứng,
// thêm bản dịch tiếng Anh vào ../i18n.en.ts. onboarding.test.ts tự kiểm tra selector có trong mã nguồn.
// Nguyên tắc nội dung: phần mềm chỉ ghi nhận thông số đo, không chẩn đoán, không gợi ý độ.
import type { ChecklistItemDef, JourneyDef, TourDef } from '../types.ts';

const welcome: TourDef = {
  id: 'welcome',
  title: 'Chào mừng đến HOLO Optical',
  screen: 'Tổng quan',
  summary: 'Làm quen menu, màn bán hàng và danh sách việc cần làm.',
  routes: ['/'],
  steps: [
    {
      title: 'Chào mừng đến HOLO Optical',
      body: 'Hướng dẫn sẽ đi lần lượt qua các màn chính của cửa hàng kính. Bấm "Tiếp" để xem, "Bỏ qua" để dừng; mở lại và tiếp tục bất cứ lúc nào ở mục Hướng dẫn.',
    },
    {
      target: ['nav-main', 'nav-mobile-menu'],
      title: 'Menu chính',
      body: 'Các màn được chia theo nhóm: Bán hàng, Đo mắt & đơn kính, Hàng hóa & kho, Quản trị. Bạn chỉ thấy các màn mà tài khoản được phép dùng.',
      side: 'right',
    },
    {
      target: 'nav-pos',
      device: 'desktop',
      optional: true, // thợ lắp kính không có quyền bán hàng: không có nút này
      title: 'Màn bán hàng (F1)',
      body: 'Bấm đây hoặc phím F1 ở bất kỳ đâu để bán lẻ gọng, kính mát, kính áp tròng, phụ kiện.',
      side: 'bottom',
    },
    {
      target: 'onb-checklist',
      route: '/',
      optional: true,
      title: 'Việc cần làm để bắt đầu',
      body: 'Danh sách 6 việc tự đánh dấu khi bạn làm xong (tính từ dữ liệu cửa hàng). Bấm một việc để được hướng dẫn từng bước.',
      side: 'bottom',
    },
    {
      target: 'onb-help',
      title: 'Cần trợ giúp?',
      body: 'Nút ❓ ở góc màn hình mở hướng dẫn từ màn đang xem đến hết, hoặc chỉ màn đó. Trang Hướng dẫn trong menu cho xem lại toàn bộ hoặc tiếp tục từ chỗ dừng.',
      side: 'left',
    },
  ],
};

const storeInfo: TourDef = {
  id: 'store-info',
  title: 'Cài đặt cửa hàng',
  screen: 'Cài đặt cửa hàng',
  summary: 'Thông tin in trên phiếu, mức cọc, hẹn khám lại, bảo hành.',
  routes: ['/settings'],
  perms: ['settings.manage'],
  steps: [
    {
      target: 'settings-store',
      route: '/settings',
      title: 'Thông tin cửa hàng',
      body: 'Điền số điện thoại, địa chỉ và lời chào cuối hóa đơn. Các thông tin này được in trên hóa đơn và phiếu đơn kính.',
      side: 'bottom',
    },
    {
      target: 'settings-optical',
      title: 'Đơn kính, bảo hành, nhắc khám lại',
      body: 'Đặt mức cọc tối thiểu khi chốt đơn, số tháng hẹn khám lại, thời hạn bảo hành gọng và tròng.',
      side: 'top',
    },
    {
      target: 'settings-save',
      title: 'Lưu cài đặt',
      body: 'Bấm "Lưu cài đặt" sau khi sửa. Việc này trong danh sách tự đánh dấu xong khi đã có số điện thoại hoặc địa chỉ.',
      side: 'bottom',
    },
  ],
};

const products: TourDef = {
  id: 'products',
  title: 'Gọng, tròng & hàng hóa',
  screen: 'Gọng, tròng & hàng hóa',
  summary: 'Thêm gọng, tròng theo độ, kính áp tròng, phụ kiện, dịch vụ; nhập từ Excel.',
  routes: ['/products'],
  perms: ['products.write'],
  steps: [
    {
      target: 'products-tabs',
      route: '/products',
      title: 'Sản phẩm, danh mục, đơn vị',
      body: 'Ba thẻ để quản lý danh sách hàng (gọng, tròng, kính áp tròng, kính mát, phụ kiện, dịch vụ), nhóm hàng và đơn vị tính.',
      side: 'bottom',
    },
    {
      target: 'products-filter',
      title: 'Tìm và lọc',
      body: 'Gõ tên, mã hàng hoặc quét mã vạch; lọc theo danh mục, đang bán hoặc ngừng bán.',
      side: 'bottom',
    },
    {
      target: 'products-import',
      title: 'Nhập nhiều hàng từ Excel',
      body: 'Tải file mẫu, điền danh sách gọng, tròng, xem trước rồi nhập một lần.',
      side: 'bottom',
    },
    {
      target: 'products-add',
      title: 'Thêm sản phẩm',
      body: 'Bấm "Thêm sản phẩm" để mở form. Hướng dẫn sẽ tự đi tiếp khi form hiện ra.',
      side: 'bottom',
      advanceWhen: { appear: 'product-form' },
    },
    {
      target: 'product-form',
      optional: true,
      title: 'Thông tin sản phẩm',
      body: 'Nhập tên, loại hàng (gọng, tròng, kính áp tròng...), giá vốn, giá bán. Tròng có sẵn khai báo theo độ; kính áp tròng, nước ngâm quản lý theo lô và hạn dùng. Bấm Lưu khi xong.',
      side: 'top',
    },
  ],
};

const inventory: TourDef = {
  id: 'inventory',
  title: 'Nhập hàng & kho',
  screen: 'Nhập hàng & kho',
  summary: 'Phiếu nhập gọng, tròng, kính áp tròng (theo lô); xem tồn kho.',
  routes: ['/receipts', '/inventory'],
  perms: ['inventory.receive'],
  steps: [
    {
      target: 'receipts-new',
      route: '/receipts',
      title: 'Tạo phiếu nhập',
      body: 'Mỗi lần nhập hàng từ nhà cung cấp tạo một phiếu: chọn hàng, số lượng, giá nhập; kính áp tròng và nước ngâm ghi thêm số lô, hạn dùng.',
      side: 'bottom',
    },
    {
      target: 'receipts-list',
      title: 'Xác nhận nhập kho',
      body: 'Đối chiếu chứng từ với hàng thực nhận rồi bấm "Xác nhận nhập kho". Phiếu đã nhập kho không sửa được, chỉ hủy (tồn kho được trả lại).',
      side: 'top',
    },
    {
      target: 'inventory-stats',
      route: '/inventory',
      title: 'Tồn kho',
      body: 'Số mặt hàng, giá trị tồn theo giá vốn và số hàng đã hết.',
      side: 'bottom',
    },
    {
      target: 'inventory-filter',
      title: 'Hàng sắp hết',
      body: 'Đánh dấu "Chỉ hàng hết / âm" để biết cần nhập gì. Bấm vào một dòng để xem thẻ kho (lịch sử nhập, xuất).',
      side: 'bottom',
    },
  ],
};

const eyecare: TourDef = {
  id: 'eyecare',
  title: 'Hồ sơ khách & đo mắt',
  screen: 'Hồ sơ khách & đo mắt',
  summary: 'Thêm khách, ghi kết quả đo, xem lịch sử đo và đơn kính của khách.',
  routes: ['/eyecare'],
  perms: ['exams.read'],
  steps: [
    {
      target: 'eyecare-add',
      route: '/eyecare',
      title: 'Thêm khách',
      body: 'Khách mới: nhập tên, số điện thoại, năm sinh. Khách cũ: tìm theo tên hoặc số điện thoại ở ô bên dưới.',
      side: 'bottom',
    },
    {
      target: 'eyecare-list',
      title: 'Mở hồ sơ khách',
      body: 'Bấm vào một khách để xem hồ sơ. Hướng dẫn sẽ tự đi tiếp khi hồ sơ hiện ra.',
      side: 'right',
      advanceWhen: { appear: 'eyecare-profile' },
    },
    {
      target: 'eyecare-profile',
      optional: true,
      title: 'Lần đo gần nhất',
      body: 'Độ mới nhất của hai mắt (SPH, CYL, AXIS, ADD, PD) và ngày hẹn khám lại. Bấm "Lập đơn kính" để làm kính theo lần đo này.',
      side: 'bottom',
    },
    {
      target: 'eyecare-exam',
      optional: true,
      title: 'Ghi kết quả đo',
      body: 'Ghi thông số do người có chuyên môn đo tại cửa hàng hoặc đơn kính khách mang tới. Phần mềm chỉ ghi nhận, không chẩn đoán, không gợi ý độ.',
      side: 'bottom',
    },
    {
      target: 'eyecare-history',
      optional: true,
      title: 'Lịch sử đo',
      body: 'Mọi lần đo được giữ lại. Sai thì "Đính chính" (tạo bản mới kèm lý do) hoặc hủy bản đo, không sửa đè số cũ.',
      side: 'top',
    },
  ],
};

const glasses: TourDef = {
  id: 'glasses',
  title: 'Đơn kính & gia công',
  screen: 'Đơn kính & gia công',
  summary: 'Lập đơn gọng + tròng, thu cọc, theo dõi chờ tròng, lắp, kiểm tra, giao kính.',
  routes: ['/glasses'],
  perms: ['exams.read'],
  steps: [
    {
      target: 'glasses-new',
      route: '/glasses',
      optional: true,
      title: 'Lập đơn kính',
      body: 'Chọn khách, lần đo, gọng và tròng cho từng mắt. Đơn bắt đầu là báo giá; khách đồng ý thì "Chốt đơn, thu cọc". Tròng chưa có sẵn sẽ tự tạo phiếu đặt tròng nhà cung cấp.',
      side: 'bottom',
    },
    {
      target: 'glasses-stats',
      route: '/glasses',
      title: 'Đơn đang ở đâu',
      body: 'Số đơn chờ tròng, đang lắp, chờ kiểm tra, chờ khách lấy và số đơn trễ hẹn (báo đỏ).',
      side: 'bottom',
    },
    {
      target: 'glasses-filter',
      title: 'Lọc đơn',
      body: 'Lọc theo trạng thái, tìm theo mã đơn, tên hoặc số điện thoại khách; chỉ xem đơn trễ hẹn. Thợ lắp chọn "Việc của tôi" để thấy đơn được giao.',
      side: 'bottom',
    },
    {
      target: 'glasses-list',
      title: 'Mở một đơn',
      body: 'Bấm vào một đơn để xem chi tiết. Hướng dẫn sẽ tự đi tiếp khi đơn mở ra.',
      side: 'top',
      advanceWhen: { appear: 'glasses-actions' },
    },
    {
      target: 'glasses-actions',
      optional: true,
      title: 'Việc tiếp theo của đơn',
      body: 'Các nút đổi theo trạng thái: in phiếu cho khách, phiếu gia công cho thợ (không hiện giá), phân công thợ, báo lắp xong, kiểm tra thành phẩm, giao kính và thu đủ tiền, bảo hành.',
      side: 'bottom',
    },
    {
      target: 'glasses-progress',
      optional: true,
      title: 'Tiến trình',
      body: 'Ai làm gì, lúc nào: chốt đơn, nhận tròng, lắp, kiểm tra, giao. Thao tác cần duyệt có ghi tên người duyệt.',
      side: 'top',
    },
  ],
};

const sales: TourDef = {
  id: 'sales',
  title: 'Bán hàng',
  screen: 'Bán hàng',
  summary: 'Bán lẻ gọng, kính mát, kính áp tròng theo lô; thanh toán và in lại.',
  routes: ['/pos'],
  perms: ['sales.create'],
  steps: [
    {
      target: 'pos-open-shift',
      route: '/pos',
      optional: true,
      title: 'Mở ca trước khi bán',
      body: 'Nhập tiền mặt đang có trong két rồi bấm "Mở ca". Hướng dẫn sẽ tự đi tiếp khi ca đã mở.',
      advanceWhen: { appear: 'pos-search' },
    },
    {
      target: 'pos-search',
      route: '/pos',
      title: 'Tìm hàng (F3)',
      body: 'Quét mã vạch hoặc gõ tên, mã hàng rồi Enter để thêm vào đơn. Phím F3 đưa con trỏ về ô này.',
      side: 'bottom',
    },
    {
      target: 'pos-drafts',
      title: 'Nhiều đơn cùng lúc (F2)',
      body: 'Mỗi tab là một đơn đang bán dở. F2 tạo đơn mới, Ctrl+Tab chuyển đơn: khách chưa trả xong vẫn phục vụ được khách khác.',
      side: 'bottom',
    },
    {
      target: 'pos-cart',
      title: 'Đơn hàng',
      body: 'Kính áp tròng, nước ngâm tự lấy lô hạn gần trước và chặn lô đã hết hạn. Sửa số lượng bằng +/-, bấm vào đơn giá để giảm giá dòng.',
      side: 'top',
    },
    {
      target: 'pos-customer',
      title: 'Chọn khách (F4)',
      body: 'Gắn khách để theo dõi lịch sử mua hoặc ghi nợ. Không chọn = khách lẻ.',
      side: 'left',
    },
    {
      target: 'pos-totals',
      title: 'Tổng tiền và giảm giá đơn (F8)',
      body: 'Kiểm tra số tiền khách cần trả. F8 giảm giá cả đơn; vượt hạn mức sẽ cần quản lý nhập PIN.',
      side: 'left',
    },
    {
      target: 'pos-pay',
      title: 'Thanh toán (F9)',
      body: 'Tiền mặt (tự tính tiền thừa), chuyển khoản VietQR, thẻ, kết hợp hoặc ghi nợ.',
      side: 'top',
    },
    {
      target: 'pos-reprint',
      title: 'In lại đơn trước (F10)',
      body: 'Khách cần thêm một bản hóa đơn? Bấm đây hoặc F10.',
      side: 'top',
    },
    {
      target: 'pos-shortcuts',
      device: 'desktop',
      title: 'Phím tắt',
      body: 'Các phím tắt luôn hiện ở đây. Thuộc vài phím là bán nhanh hơn nhiều.',
      side: 'top',
    },
  ],
};

const rechecks: TourDef = {
  id: 'rechecks',
  title: 'Nhắc khám lại',
  screen: 'Nhắc khám lại',
  summary: 'Khách đến hạn khám lại, ghi kết quả liên hệ, xuất Excel.',
  routes: ['/rechecks'],
  perms: ['customers.read'],
  steps: [
    {
      target: 'rechecks-list',
      route: '/rechecks',
      title: 'Khách đến hạn khám lại',
      body: 'Danh sách khách có hẹn khám lại sắp tới hoặc đã quá hạn. Gọi cho khách rồi ghi kết quả: không nghe máy, đã hẹn khám, từ chối.',
      side: 'top',
    },
    {
      target: 'rechecks-export',
      title: 'Xuất Excel',
      body: 'Tải danh sách về máy để chia việc gọi điện hoặc nhắn tin.',
      side: 'left',
    },
  ],
};

const lots: TourDef = {
  id: 'lots',
  title: 'Lô và hạn dùng',
  screen: 'Lô & hạn dùng',
  summary: 'Kính áp tròng, nước ngâm: lô hết hạn, cận hạn, cách ly / thu hồi.',
  routes: ['/lots'],
  perms: ['inventory.read'],
  steps: [
    {
      target: 'lots-stats',
      route: '/lots',
      title: 'Lô cần xử lý',
      body: 'Số lô hết hạn còn tồn (không bán được, cần trả nhà cung cấp hoặc hủy), lô cận hạn và lô đang cách ly / thu hồi.',
      side: 'bottom',
    },
    {
      target: 'lots-filter',
      title: 'Lọc lô',
      body: 'Xem lô cần chú ý, cận hạn, hết hạn hoặc tất cả lô còn tồn; tìm theo tên hàng hoặc số lô.',
      side: 'bottom',
    },
    {
      target: 'lots-list',
      title: 'Chi tiết lô',
      body: 'Bấm vào một lô để xem lô nhập từ phiếu nào, đã bán ở hóa đơn nào; cách ly, thu hồi, trả nhà cung cấp hoặc lập biên bản hủy (cần quyền tương ứng).',
      side: 'top',
    },
    {
      target: 'lots-export',
      title: 'Xuất Excel tồn theo lô',
      body: 'Tải danh sách lô đang lọc về máy.',
      side: 'left',
    },
  ],
};

const reports: TourDef = {
  id: 'reports',
  title: 'Báo cáo',
  screen: 'Báo cáo',
  summary: 'Doanh thu, lãi gộp, công nợ, đơn hủy; xuất Excel.',
  routes: ['/reports'],
  perms: ['reports.view'],
  steps: [
    {
      target: 'reports-tabs',
      route: '/reports',
      title: 'Các loại báo cáo',
      body: 'Doanh thu và lãi gộp, công nợ khách hàng, đơn hủy. Lãi từng đơn kính xem ở mục "Lãi đơn kính".',
      side: 'bottom',
    },
    {
      target: 'reports-filter',
      optional: true,
      title: 'Khoảng ngày và cách nhóm',
      body: 'Chọn hôm nay, tuần, tháng hoặc khoảng tùy ý; nhóm theo ngày, sản phẩm, danh mục, nhân viên hoặc hình thức thanh toán.',
      side: 'bottom',
    },
    {
      target: 'reports-stats',
      optional: true,
      title: 'Số liệu tổng',
      body: 'Doanh thu thuần, lãi gộp, bán ghi nợ và đơn hủy trong khoảng đã chọn.',
      side: 'bottom',
    },
    {
      target: 'reports-export',
      title: 'Xuất Excel / CSV',
      body: 'Tải báo cáo về máy để gửi kế toán hoặc lưu trữ.',
      side: 'left',
    },
  ],
};

const printing: TourDef = {
  id: 'printing',
  title: 'In hóa đơn',
  summary: 'Khổ giấy, in im lặng, in lại hóa đơn đã bán.',
  routes: ['/sales'],
  perms: ['settings.manage'],
  steps: [
    {
      target: 'settings-print',
      route: '/settings',
      title: 'Cài đặt in',
      body: 'Chọn khổ giấy 80 mm hoặc 58 mm. Bật "In im lặng" để in thẳng ra máy in mặc định, không hiện hộp thoại.',
      side: 'top',
    },
    {
      target: 'sales-list',
      route: '/sales',
      title: 'In lại hóa đơn đã bán',
      body: 'Bấm vào một đơn để xem chi tiết và in lại. Ở màn bán hàng, F10 in lại đơn vừa bán. Phiếu đơn kính in ở màn chi tiết đơn kính.',
      side: 'top',
    },
  ],
};

// Chưa có tour "Có gì mới": 0.1.0 là bản đầu tiên. Bản sau thêm TourDef với whatsNewVersion (xem docs/onboarding.md).
const glassesNew: TourDef = {
  id: 'glasses-new',
  title: 'Lập đơn kính',
  screen: 'Lập đơn kính',
  summary: 'Chọn khách và lần đo, thêm gọng, tròng từng mắt, dịch vụ; giảm giá, hẹn lấy, lưu báo giá.',
  routes: ['/glasses/new'],
  perms: ['glasses.create'],
  steps: [
    {
      target: 'gf-customer',
      route: '/glasses/new',
      title: 'Khách và kết quả đo',
      body: 'Tìm khách theo tên hoặc số điện thoại, rồi chọn lần đo còn hiệu lực để lấy độ cầu, độ loạn, trục, PD. Khách chưa đo thì ghi kết quả đo ở màn Hồ sơ khách & đo mắt trước.',
      side: 'bottom',
    },
    {
      target: 'gf-lines',
      title: 'Gọng, tròng, dịch vụ',
      body: 'Thêm gọng, tròng cho từng mắt (phải / trái) và dịch vụ như cắt mài. Tròng không có sẵn trong kho thì chọn nhà cung cấp: khi chốt đơn phần mềm tự tạo phiếu đặt tròng.',
      side: 'top',
    },
    {
      target: 'gf-money',
      title: 'Tiền và hẹn lấy',
      body: 'Giảm giá (ghi lý do), ngày giờ hẹn lấy kính và ghi chú. Tạm tính và tổng đơn cập nhật ngay.',
      side: 'top',
    },
    {
      target: 'gf-save',
      title: 'Lưu báo giá',
      body: 'Đơn lưu dưới dạng báo giá, chưa trừ kho. Khách đồng ý thì mở đơn và bấm "Chốt đơn, thu cọc".',
      side: 'top',
    },
  ],
};

const lensOrders: TourDef = {
  id: 'lens-orders',
  title: 'Đặt tròng nhà cung cấp',
  screen: 'Đặt tròng NCC',
  summary: 'Theo dõi phiếu đặt tròng theo đơn kính, nhận tròng và ghi giá vốn thực tế.',
  routes: ['/lens-orders'],
  perms: ['exams.read'],
  steps: [
    {
      target: 'lens-tabs',
      route: '/lens-orders',
      title: 'Phiếu đặt tròng',
      body: 'Mỗi tròng phải đặt riêng (độ đặc biệt, đa tròng...) có một phiếu, tự tạo khi chốt đơn kính hoặc khi làm lại, bảo hành. Lọc đang chờ, đã nhận, đã hủy.',
      side: 'bottom',
    },
    {
      target: 'lens-list',
      title: 'Danh sách tròng đang chờ',
      body: 'Đơn kính, khách, thông số tròng, nhà cung cấp, ngày đặt. Bấm mã đơn để mở đơn kính tương ứng.',
      side: 'top',
    },
    {
      target: 'lens-receive',
      optional: true,
      title: 'Nhận tròng',
      body: 'Tròng về thì bấm "Nhận tròng", nhập giá vốn thực tế và số phiếu giao của nhà cung cấp. Đơn kính chuyển sang chờ lắp.',
      side: 'left',
    },
  ],
};

const glassesProfit: TourDef = {
  id: 'glasses-profit',
  title: 'Lãi từng đơn kính',
  screen: 'Lãi đơn kính',
  summary: 'Doanh thu, giá vốn gọng tròng và chi phí làm lại của từng đơn đã giao; xuất Excel.',
  routes: ['/glasses-profit'],
  perms: ['reports.view'],
  steps: [
    {
      target: 'profit-range',
      route: '/glasses-profit',
      title: 'Chọn khoảng ngày',
      body: 'Tính theo ngày giao kính. Mặc định từ đầu tháng tới hôm nay.',
      side: 'bottom',
    },
    {
      target: 'profit-stats',
      optional: true,
      title: 'Tổng trong kỳ',
      body: 'Số đơn đã giao và số lần làm lại, doanh thu, giá vốn + chi phí (gọng, tròng, làm lại, bảo hành) và lãi.',
      side: 'bottom',
    },
    {
      target: 'profit-list',
      title: 'Lãi từng đơn',
      body: 'Đơn lãi âm hiện đỏ, thường do làm lại tròng. Bấm một đơn để mở chi tiết và xem tiến trình.',
      side: 'top',
    },
    {
      target: 'profit-export',
      title: 'Xuất Excel',
      body: 'Tải bảng lãi từng đơn về máy để đối chiếu hoặc gửi kế toán.',
      side: 'left',
    },
  ],
};

const customers: TourDef = {
  id: 'customers',
  title: 'Khách hàng và công nợ',
  screen: 'Khách hàng',
  summary: 'Tìm khách, xem sổ công nợ và lịch sử mua, thu nợ, thêm khách mới.',
  routes: ['/customers'],
  perms: ['customers.read'],
  steps: [
    {
      target: 'customers-filter',
      route: '/customers',
      title: 'Tìm khách',
      body: 'Gõ tên, số điện thoại hoặc mã khách (không cần dấu). Đánh dấu "Chỉ khách đang nợ" để xem ai còn nợ.',
      side: 'bottom',
    },
    {
      target: 'customers-add',
      optional: true,
      title: 'Thêm khách',
      body: 'Tên, số điện thoại, địa chỉ, nhóm giá; quản lý đặt được hạn mức nợ và nợ đầu kỳ. Khách đo mắt, cắt kính dùng chung danh sách này.',
      side: 'bottom',
    },
    {
      target: 'customers-list',
      title: 'Danh sách khách',
      body: 'Mỗi dòng có nhóm giá, hạn mức nợ và số đang nợ. Bấm một khách để xem chi tiết; hướng dẫn tự đi tiếp khi chi tiết mở ra.',
      side: 'top',
      advanceWhen: { appear: 'customer-detail' },
    },
    {
      target: 'customer-detail',
      optional: true,
      title: 'Sổ công nợ và thu nợ',
      body: 'Số đang nợ, hạn mức, sổ công nợ từng lần phát sinh và lịch sử mua hàng. Khách trả nợ thì bấm "Thu nợ" và in phiếu thu.',
      side: 'bottom',
    },
  ],
};

export const TOURS: TourDef[] = [welcome, storeInfo, products, inventory, eyecare, glassesNew, glasses, lensOrders, sales, customers, rechecks, glassesProfit, lots, reports, printing];

/**
 * Hành trình đầy đủ theo thứ tự nghiệp vụ cửa hàng kính: cài đặt → gọng, tròng & hàng hóa → nhập hàng → hồ sơ khách
 * & đo mắt → đơn kính & gia công (giao kính) → bán hàng → nhắc khám lại → báo cáo. Màn người dùng không có quyền thì
 * tự bỏ qua (thợ lắp kính: Tổng quan → Hồ sơ khách & đo mắt → Đơn kính & gia công).
 */
export const FULL_JOURNEY: JourneyDef = {
  id: 'journey-full',
  title: 'Hướng dẫn đầy đủ',
  summary: 'Đi lần lượt qua các màn chính, từ cài đặt cửa hàng, nhập gọng, tròng tới đo mắt, lập đơn kính, giao kính và xem báo cáo.',
  tourIds: ['welcome', 'store-info', 'products', 'inventory', 'eyecare', 'glasses-new', 'glasses', 'lens-orders', 'sales', 'customers', 'rechecks', 'glasses-profit', 'reports'],
  autoStartRoles: ['admin'],
};
export const JOURNEYS: JourneyDef[] = [FULL_JOURNEY];

/** Checklist người mới (chỉ hiện cho chủ cửa hàng, xem CHECKLIST_PERM). */
export const CHECKLIST: ChecklistItemDef[] = [
  { id: 'store-info', title: 'Điền thông tin cửa hàng', tourId: 'store-info', fact: 'storeInfo' },
  { id: 'first-product', title: 'Thêm gọng, tròng đầu tiên', tourId: 'products', fact: 'hasProduct' },
  { id: 'stock', title: 'Nhập hàng vào kho', tourId: 'inventory', fact: 'hasReceipt' },
  { id: 'first-exam', title: 'Ghi kết quả đo cho khách', tourId: 'eyecare' },
  { id: 'first-glasses', title: 'Lập đơn kính đầu tiên', tourId: 'glasses', fact: 'hasGlasses' },
  { id: 'reports', title: 'Xem báo cáo', tourId: 'reports', events: ['visit:/reports'] },
];

/** Quyền cần có để thấy checklist người mới (chủ cửa hàng). */
export const CHECKLIST_PERM = 'settings.manage';
