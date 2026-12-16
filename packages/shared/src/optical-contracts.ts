// SPDX-License-Identifier: GPL-3.0-or-later
// Zod schema cho API kính mắt: kết quả đo, đơn kính, gia công, thu tiền, bảo hành, nhắc khám lại.
import { z } from 'zod';

const id = z.string().min(1).max(64);
const money = z.number().int().min(0).max(1e13);
const optText = (max = 255) => z.string().trim().max(max).optional().nullable();
const pw = z.number().int().min(-3000).max(3000).nullable().optional();
const axis = z.number().int().min(0).max(180).nullable().optional();
const pd = z.number().int().min(100).max(1000).nullable().optional();

export const EyeInput = z.object({ sph: pw, cyl: pw, axis, add: pw, va: optText(20) });
export type EyeInput = z.infer<typeof EyeInput>;

export const ExamInput = z.object({
  customerId: id,
  examAt: z.number().int().optional(),
  /** in_store: đo tại cửa hàng; external: khách mang đơn kính / kết quả đo từ cơ sở khác. */
  source: z.enum(['in_store', 'external']).default('in_store'),
  examinerName: z.string().trim().min(2).max(120),
  od: EyeInput,
  os: EyeInput,
  pdX10: pd,
  pdOdX10: pd,
  pdOsX10: pd,
  note: optText(500),
  /** Bản đo này sửa bản đo trước (bản cũ bị đánh dấu hủy kèm lý do). */
  supersedesId: id.optional().nullable(),
  supersedeReason: optText(300),
});
export type ExamInput = z.infer<typeof ExamInput>;
export const ExamVoidInput = z.object({ reason: z.string().trim().min(3).max(300) });

export const GlassesItemInput = z.object({
  kind: z.enum(['frame', 'lens', 'service', 'other']),
  eye: z.enum(['od', 'os']).nullable().optional(),
  source: z.enum(['stock', 'supplier', 'none']),
  productUnitId: id.nullable().optional(),
  supplierId: id.nullable().optional(),
  description: z.string().trim().max(200).optional().nullable(),
  lensIndex: optText(10),
  lensCoating: optText(120),
  qtyMilli: z.number().int().positive().max(1e9).default(1000),
  unitPriceMinor: money,
  /** Giá vốn dự kiến của tròng đặt (cập nhật khi nhận tròng). */
  unitCostMinor: money.optional(),
});
export type GlassesItemInput = z.infer<typeof GlassesItemInput>;

export const GlassesOrderInput = z.object({
  customerId: id,
  examId: id.nullable().optional(),
  items: z.array(GlassesItemInput).min(1).max(30),
  discountMinor: money.default(0),
  discountReason: optText(200),
  dueAt: z.number().int().nullable().optional(),
  note: optText(500),
});
export type GlassesOrderInput = z.infer<typeof GlassesOrderInput>;

export const GlassesPayInput = z.object({
  method: z.enum(['cash', 'bank_transfer', 'card']),
  amountMinor: money.refine((v) => v > 0, 'Số tiền phải lớn hơn 0'),
  note: optText(200),
});
export type GlassesPayInput = z.infer<typeof GlassesPayInput>;

export const GlassesConfirmInput = z.object({
  expectedVersion: z.number().int().min(0),
  deposit: GlassesPayInput.nullable().optional(),
});
export const GlassesAssignInput = z.object({ technicianId: id });
export const GlassesQcInput = z.object({
  pass: z.boolean(),
  reason: optText(300),
  /** Không đạt: refit = tháo lắp lại; remake_lens = làm lại tròng (mắt nào). */
  redo: z.enum(['refit', 'remake_lens']).optional(),
  eyes: z.array(z.enum(['od', 'os'])).max(2).optional(),
});
export const GlassesDeliverInput = z.object({ payments: z.array(GlassesPayInput).max(3).default([]) });
export const GlassesCancelInput = z.object({
  reason: z.string().trim().min(3).max(300),
  refundMinor: money.default(0),
  refundMethod: z.enum(['cash', 'bank_transfer', 'card']).default('cash'),
});
export const LensReceiveInput = z.object({ costMinor: money, supplierRef: optText(60) });
export const WarrantyClaimInput = z.object({
  part: z.enum(['frame', 'lens']),
  issue: z.string().trim().min(3).max(300),
  resolution: z.enum(['repair', 'replace', 'refuse']),
  feeMinor: money.default(0),
  feeMethod: z.enum(['cash', 'bank_transfer', 'card']).default('cash'),
  costMinor: money.default(0),
});
export const RecheckContactInput = z.object({
  customerId: id,
  result: z.enum(['called', 'booked', 'declined', 'no_answer']),
  note: optText(300),
});
