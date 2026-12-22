// SPDX-License-Identifier: GPL-3.0-or-later
// Zod schemas cho input API (dùng chung server validate + web form) và kiểu DTO trả về.
import { z } from 'zod';
import type { Permission, RoleCode, DiscountLimits } from './permissions.ts';

const id = z.string().min(1).max(64);
const money = z.number().int().min(0).max(1e13);
const qty = z.number().int().positive().max(1e12);
const text = (max = 255) => z.string().trim().max(max);
const optText = (max = 255) => z.string().trim().max(max).optional().nullable();

// ---------------- Auth / setup
export const SetupInput = z.object({
  storeName: text(120).min(1),
  storePhone: optText(30),
  storeAddress: optText(255),
  adminUsername: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_.]+$/),
  adminFullName: text(80).min(1),
  adminPassword: z.string().min(8).max(128),
  adminPin: z.string().regex(/^\d{4,6}$/),
  sampleData: z.boolean().default(false),
  /** Chỉ chế độ máy chủ: mã khởi tạo in ra trong nhật ký máy chủ lần chạy đầu. */
  setupToken: z.string().trim().max(64).optional(),
});
export type SetupInput = z.infer<typeof SetupInput>;

export const LoginInput = z.object({ username: z.string().trim().min(1).max(40), password: z.string().min(1).max(128) });
export const ApproveInput = z.object({ username: z.string().trim().min(1).max(40), pin: z.string().regex(/^\d{4,6}$/), permission: z.string().max(60) });
export const ChangePasswordInput = z.object({ oldPassword: z.string().min(1), newPassword: z.string().min(8).max(128) });

export const UserInput = z.object({
  username: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_.]+$/),
  fullName: text(80).min(1),
  role: z.enum(['admin', 'manager', 'optometrist', 'technician', 'cashier']),
  password: z.string().min(8).max(128).optional(),
  pin: z.string().regex(/^\d{4,6}$/).optional().nullable(),
  active: z.boolean().default(true),
});

// ---------------- Catalog
export const OPTICAL_KINDS = ['frame', 'lens', 'contact', 'solution', 'sunglasses', 'accessory', 'service', 'other'] as const;
export const OpticalKind = z.enum(OPTICAL_KINDS);
export type OpticalKind = z.infer<typeof OpticalKind>;
/** Độ khúc xạ, đơn vị 0,01 diop, bước 0,25 D. */
export const power = z.number().int().min(-3000).max(3000).refine((v) => v % 25 === 0, 'Độ phải theo bước 0,25');
export const CategoryInput = z.object({ name: text(80).min(1), active: z.boolean().default(true) });
export const UnitInput = z.object({ name: text(30).min(1), allowDecimal: z.boolean().default(false), active: z.boolean().default(true) });

export const ProductUnitInput = z.object({
  id: id.optional(),
  unitId: id,
  factor: z.number().int().min(1).max(100000),
  isBase: z.boolean(),
  retailPriceMinor: money,
  wholesalePriceMinor: money.nullable().optional(),
  barcodes: z.array(z.string().trim().min(1).max(64)).max(10).default([]),
  active: z.boolean().default(true),
});
export const ProductInput = z.object({
  sku: z.string().trim().max(40).optional().nullable(), // trống -> tự sinh
  name: text(200).min(1),
  categoryId: id.nullable().optional(),
  trackInventory: z.boolean().default(true),
  active: z.boolean().default(true),
  units: z.array(ProductUnitInput).min(1).max(10),
  // Kính mắt: loại hàng, thông tin gọng / tròng. Lô + hạn dùng cho kính áp tròng, nước ngâm.
  trackLots: z.boolean().default(false),
  opticalKind: OpticalKind.default('other'),
  brand: optText(80),
  model: optText(80),
  color: optText(60),
  material: optText(60),
  frameSize: optText(40),
  lensIndex: optText(10),
  lensCoating: optText(120),
  /** Độ cầu / độ loạn của tròng hoặc kính áp tròng có sẵn, đơn vị 0,01 D (−2,25 D = −225). */
  sphCdpt: power.optional().nullable(),
  cylCdpt: power.optional().nullable(),
  warrantyMonths: z.number().int().min(0).max(120).optional().nullable(),
});
export type ProductInput = z.infer<typeof ProductInput>;

// ---------------- Partners
export const CustomerInput = z.object({
  name: text(120).min(1),
  phone: optText(30),
  groupId: id.nullable().optional(),
  creditLimitMinor: money.nullable().optional(),
  address: optText(255),
  taxCode: optText(20),
  note: optText(500),
  openingDebtMinor: z.number().int().min(0).max(1e13).optional(),
  birthYear: z.number().int().min(1900).max(2100).optional().nullable(),
  active: z.boolean().default(true),
});
export const SupplierInput = z.object({
  name: text(120).min(1),
  phone: optText(30),
  address: optText(255),
  note: optText(500),
  active: z.boolean().default(true),
});

// ---------------- Inventory
export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày phải dạng YYYY-MM-DD');
export const ReceiptItemInput = z.object({
  productUnitId: id,
  qtyMilli: qty,
  unitCostMinor: money,
  lotNo: optText(40),
  expiryDate: isoDate.optional().nullable(),
  mfgDate: isoDate.optional().nullable(),
});
export const ReceiptInput = z.object({
  supplierId: id.nullable().optional(),
  receivedAt: z.number().int().optional(),
  note: optText(500),
  supplierInvoiceNo: optText(40),
  items: z.array(ReceiptItemInput).max(1000),
});
export const CountCreateInput = z.object({ categoryId: id.nullable().optional(), note: optText(500) });
export const CountItemsInput = z.object({
  items: z.array(z.object({ variantId: id, countedQtyMilli: z.number().int().min(0).max(1e12).nullable() })).max(5000).default([]),
  lots: z.array(z.object({ lotId: id, countedQtyMilli: z.number().int().min(0).max(1e12).nullable() })).max(5000).default([]),
});
export const ReceiptConfirmInput = z.object({ docChecked: z.boolean().optional() });
export const AdjustmentInput = z.object({
  reason: z.enum(['damaged', 'lost', 'internal_use', 'other']),
  note: optText(500),
  items: z.array(z.object({ variantId: id, lotId: id.optional().nullable(), qtyDeltaMilli: z.number().int().refine((v) => v !== 0) })).min(1).max(1000),
});

// ---------------- Lô, hạn dùng (kính áp tròng, nước ngâm)
export const LotStatus = z.enum(['active', 'quarantine', 'recalled']);
export type LotStatus = z.infer<typeof LotStatus>;
export const LotStatusInput = z.object({ status: LotStatus, reason: text(300).min(3) });
export const LotDocInput = z.object({
  type: z.enum(['supplier_return', 'disposal']),
  supplierId: id.nullable().optional(),
  reason: text(300).min(3),
  /** Biên bản hủy: hình thức hủy (tiêu hủy, chuyển đơn vị xử lý chất thải...). */
  method: optText(200),
  /** Biên bản hủy: người chứng kiến (họ tên, chức vụ), bắt buộc với biên bản hủy. */
  witnesses: optText(400),
  note: optText(500),
  items: z.array(z.object({ lotId: id, qtyMilli: qty })).min(1).max(500),
});

// ---------------- Shifts
export const ShiftOpenInput = z.object({ openingCashMinor: money });
export const ShiftCloseInput = z.object({ countedCashMinor: money, note: optText(500) });

// ---------------- Sales
export const DraftCreateInput = z.object({ clientRef: z.string().max(64).optional() });
export const DraftPatchInput = z.object({
  customerId: id.nullable().optional(),
  note: optText(500),
  orderDiscountMinor: money.optional(),
  label: optText(40),
});
export const DraftAddItemInput = z
  .object({ productUnitId: id.optional(), barcode: z.string().trim().max(64).optional(), qtyMilli: qty.default(1000) })
  .refine((v) => v.productUnitId || v.barcode, 'Cần productUnitId hoặc barcode');
export const DraftItemPatchInput = z.object({
  qtyMilli: qty.optional(),
  unitPriceMinor: money.optional(),
  discountMinor: money.optional(),
});
export const PaymentMethod = z.enum(['cash', 'bank_transfer', 'card']);
export type PaymentMethod = z.infer<typeof PaymentMethod>;
export const CheckoutInput = z.object({
  expectedVersion: z.number().int().min(0),
  payments: z
    .array(
      z.object({
        method: PaymentMethod,
        amountMinor: money,
        tenderedMinor: money.optional(),
        reference: optText(60),
      }),
    )
    .max(5),
  debtMinor: money.default(0),
  confirmClock: z.boolean().optional(),
});
export type CheckoutInput = z.infer<typeof CheckoutInput>;
export const VoidInput = z.object({ reason: text(255).min(3) });
export const DebtPaymentInput = z.object({ amountMinor: money.refine((v) => v > 0), method: z.enum(['cash', 'bank_transfer']), note: optText(500) });

// ---------------- Settings
export const StoreSettingsInput = z.object({
  name: text(120).min(1),
  phone: optText(30),
  address: optText(255),
  taxCode: optText(20),
  receiptFooter: optText(300),
  paperWidth: z.enum(['58', '80']),
  kioskPrinting: z.boolean(),
  allowNegativeStock: z.boolean(),
  bankBin: z.string().regex(/^\d{6}$/).nullable().optional(),
  bankAccountNo: z.string().regex(/^[0-9A-Za-z]{1,19}$/).nullable().optional(),
  bankAccountName: optText(80),
  showQrOnReceipt: z.boolean(),
  backupExternalDir: optText(400),
  backupPasswordEnabled: z.boolean().optional(),
  backupOrdersExcel: z.boolean().optional(),
  updateCheckEnabled: z.boolean(),
  sessionIdleHours: z.number().int().min(1).max(72),
  nearExpiryDays: z.number().int().min(1).max(730).default(90),
  recheckMonths: z.number().int().min(1).max(60).default(12),
  recheckLeadDays: z.number().int().min(0).max(120).default(14),
  frameWarrantyMonths: z.number().int().min(0).max(60).default(12),
  lensWarrantyMonths: z.number().int().min(0).max(60).default(6),
  minDepositPct: z.number().int().min(0).max(100).default(30),
});
export type StoreSettingsInput = z.infer<typeof StoreSettingsInput>;

// ---------------- DTOs
export interface MeDto {
  user: { id: string; username: string; fullName: string; role: RoleCode };
  permissions: Permission[];
  csrfToken: string;
  store: { id: string; name: string; timezone: string };
}

export interface DiscountLimitsDto {
  limits: DiscountLimits;
}

export interface ProductUnitDto {
  id: string;
  variantId: string;
  unitId: string;
  unitName: string;
  allowDecimal: boolean;
  factor: number;
  isBase: boolean;
  retailPriceMinor: number;
  wholesalePriceMinor: number | null;
  barcodes: string[];
  active: boolean;
}
export interface ProductDto {
  id: string;
  sku: string;
  name: string;
  categoryId: string | null;
  categoryName: string | null;
  trackInventory: boolean;
  active: boolean;
  variantId: string;
  baseUnitName: string;
  avgCostMinor: number;
  qtyOnHandMilli: number;
  units: ProductUnitDto[];
  trackLots: boolean;
  opticalKind: OpticalKind;
  brand: string | null;
  model: string | null;
  color: string | null;
  material: string | null;
  frameSize: string | null;
  lensIndex: string | null;
  lensCoating: string | null;
  sphCdpt: number | null;
  cylCdpt: number | null;
  warrantyMonths: number | null;
  /** Tồn bán được: lô đang lưu hành, chưa hết hạn (hàng không theo lô = tồn). */
  sellableQtyMilli: number;
  /** Hạn dùng gần nhất trong các lô còn tồn (YYYY-MM-DD). */
  nearestExpiry: string | null;
}

export interface DraftItemDto {
  id: string;
  productUnitId: string;
  variantId: string;
  productName: string;
  sku: string;
  unitName: string;
  allowDecimal: boolean;
  factor: number;
  qtyMilli: number;
  listPriceMinor: number;
  currentListPriceMinor: number;
  unitPriceMinor: number;
  priceSource: 'list' | 'manual';
  discountMinor: number;
  grossMinor: number;
  lineTotalMinor: number;
  qtyOnHandMilli: number;
  trackLots: boolean;
  opticalKind: OpticalKind;
  sellableQtyMilli: number;
  /** Lô dự kiến xuất theo FEFO (hết hạn trước xuất trước), quy về đơn vị cơ sở. */
  lotPreview: { lotNo: string; expiryDate: string; qtyMilli: number; nearExpiry: boolean }[];
}
export interface DraftDto {
  id: string;
  label: string | null;
  status: string;
  version: number;
  customer: { id: string; name: string; phone: string | null; priceLevel: 'retail' | 'wholesale'; debtBalanceMinor: number; creditLimitMinor: number | null } | null;
  note: string | null;
  orderDiscountMinor: number;
  items: DraftItemDto[];
  totals: { grossMinor: number; discountMinor: number; totalMinor: number };
  transferRef: string;
  createdAt: number;
  updatedAt: number;
}

export interface CheckoutResultDto {
  saleId: string;
  invoiceNo: string;
  totalMinor: number;
  paidMinor: number;
  debtMinor: number;
  changeMinor: number;
  customerDebtBalanceMinor: number | null;
}

export interface ApiErrorDto {
  code: string;
  message: string;
  details?: unknown;
  requestId?: string;
}
