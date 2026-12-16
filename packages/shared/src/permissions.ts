// SPDX-License-Identifier: GPL-3.0-or-later

export const PERMISSIONS = [
  'products.read',
  'products.write',
  'products.price_override',
  'inventory.read',
  'inventory.receive',
  'inventory.count',
  'inventory.adjust',
  'sales.create',
  'sales.discount',
  'sales.void',
  'sales.view_all',
  'customers.read',
  'customers.write',
  'debt.sell',
  'debt.collect',
  'debt.override_limit',
  'shifts.open_close',
  'shifts.view_all',
  'labels.print',
  'reports.view',
  'users.manage',
  'settings.manage',
  'backup.create',
  'backup.restore',
  // Lô + hạn dùng (kính áp tròng, nước ngâm)
  'lots.manage',
  'inventory.dispose',
  'inventory.supplier_return',
  // Kính mắt
  'exams.read',
  'exams.write',
  'glasses.create',
  'glasses.workshop',
  'glasses.qc',
  'glasses.cancel',
  'glasses.warranty',
  'supplier_orders.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];
export type RoleCode = 'admin' | 'manager' | 'optometrist' | 'technician' | 'cashier';
export const ROLE_CODES: RoleCode[] = ['admin', 'manager', 'optometrist', 'technician', 'cashier'];

export const ROLE_NAMES: Record<RoleCode, string> = {
  admin: 'Quản trị',
  manager: 'Quản lý',
  optometrist: 'Kỹ thuật viên đo mắt',
  technician: 'Thợ lắp kính',
  cashier: 'Nhân viên bán hàng',
};

const MANAGER_DENY: Permission[] = ['users.manage', 'backup.restore', 'settings.manage'];

export const ROLE_PERMISSIONS: Record<RoleCode, Permission[]> = {
  admin: [...PERMISSIONS],
  manager: PERMISSIONS.filter((p) => !MANAGER_DENY.includes(p)),
  // Người đo mắt: ghi kết quả đo, tư vấn, lập đơn kính, kiểm tra kính thành phẩm.
  optometrist: [
    'products.read',
    'inventory.read',
    'customers.read',
    'customers.write',
    'exams.read',
    'exams.write',
    'glasses.create',
    'glasses.qc',
    'sales.create',
    'shifts.open_close',
    'labels.print',
  ],
  // Thợ lắp kính: xem đơn, nhận việc gia công, báo lắp xong.
  technician: ['products.read', 'inventory.read', 'customers.read', 'exams.read', 'glasses.workshop'],
  cashier: [
    'products.read',
    'inventory.read',
    'sales.create',
    'sales.discount',
    'customers.read',
    'customers.write',
    'debt.sell',
    'debt.collect',
    'shifts.open_close',
    'labels.print',
    'exams.read',
    'glasses.create',
  ],
};

export const PERMISSION_LABELS: Partial<Record<Permission, string>> = {
  'products.price_override': 'Sửa giá bán',
  'sales.discount': 'Giảm giá',
  'sales.void': 'Hủy đơn',
  'debt.override_limit': 'Bán nợ vượt hạn mức',
  'inventory.adjust': 'Điều chỉnh kho',
  'users.manage': 'Quản lý tài khoản',
  'lots.manage': 'Cách ly, thu hồi lô',
  'inventory.dispose': 'Hủy hàng',
  'inventory.supplier_return': 'Trả nhà cung cấp',
  'exams.write': 'Ghi kết quả đo mắt',
  'glasses.workshop': 'Gia công lắp kính',
  'glasses.qc': 'Kiểm tra kính thành phẩm',
  'glasses.cancel': 'Hủy đơn kính, hoàn cọc',
  'glasses.warranty': 'Bảo hành, làm lại kính',
  'supplier_orders.manage': 'Đặt tròng nhà cung cấp',
};

/** Hạn mức giảm giá theo vai trò. null = không giới hạn. */
export interface DiscountLimit {
  lineBp: number | null;
  orderBp: number | null;
  maxOrderMinor: number | null;
}
export type DiscountLimits = Record<RoleCode, DiscountLimit>;

export const DEFAULT_DISCOUNT_LIMITS: DiscountLimits = {
  cashier: { lineBp: 500, orderBp: 500, maxOrderMinor: null },
  optometrist: { lineBp: 1000, orderBp: 1000, maxOrderMinor: null },
  technician: { lineBp: 0, orderBp: 0, maxOrderMinor: null },
  manager: { lineBp: null, orderBp: null, maxOrderMinor: null },
  admin: { lineBp: null, orderBp: null, maxOrderMinor: null },
};
