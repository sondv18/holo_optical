// SPDX-License-Identifier: GPL-3.0-or-later
// Nhãn và định dạng dùng chung cho các màn kính mắt.
import { formatPower, type GlassesStatus, type OpticalKind, type ProductDto } from '@optical/shared';

export const KIND_LABEL: Record<OpticalKind, string> = {
  frame: 'Gọng kính',
  lens: 'Tròng kính',
  contact: 'Kính áp tròng',
  solution: 'Nước ngâm, nhỏ mắt',
  sunglasses: 'Kính mát',
  accessory: 'Phụ kiện',
  service: 'Dịch vụ',
  other: 'Khác',
};

export const STATUS_COLOR: Record<GlassesStatus, 'slate' | 'green' | 'red' | 'amber' | 'blue'> = {
  quote: 'slate',
  waiting_lens: 'amber',
  fitting: 'blue',
  checking: 'blue',
  ready: 'green',
  delivered: 'slate',
  cancelled: 'red',
};

export const EYE_LABEL: Record<'od' | 'os', string> = { od: 'Mắt phải (OD)', os: 'Mắt trái (OS)' };

export const PAY_KIND_LABEL: Record<string, string> = { deposit: 'Cọc / trả trước', balance: 'Thu phần còn lại', fee: 'Phí sửa / bảo hành', refund: 'Hoàn cọc' };

export const ACTION_LABEL: Record<string, string> = {
  create: 'Lập báo giá',
  edit_quote: 'Sửa báo giá',
  confirm: 'Chốt đơn',
  payment: 'Thu thêm tiền',
  assign: 'Phân công thợ',
  lens_received: 'Nhận tròng',
  lens_ready: 'Đủ tròng, chuyển lắp',
  fitted: 'Lắp xong',
  qc_pass: 'Kiểm tra đạt',
  qc_fail_refit: 'Không đạt, lắp lại',
  qc_fail_remake: 'Không đạt, làm lại tròng',
  deliver: 'Giao kính',
  cancel: 'Hủy đơn kính',
  warranty: 'Bảo hành',
};

/** Mô tả ngắn thông số hàng: thương hiệu · mẫu · màu · chiết suất · độ. */
export function productSpec(p: Pick<ProductDto, 'brand' | 'model' | 'color' | 'lensIndex' | 'lensCoating' | 'sphCdpt' | 'cylCdpt' | 'opticalKind'>): string {
  const power = p.opticalKind === 'lens' || p.opticalKind === 'contact' ? [p.sphCdpt !== null ? `SPH ${formatPower(p.sphCdpt)}` : '', p.cylCdpt ? `CYL ${formatPower(p.cylCdpt)}` : ''] : [];
  return [p.brand, p.model, p.color, p.lensIndex, p.lensCoating, ...power].filter(Boolean).join(' · ');
}

/** Độ hiển thị trong bảng: trống → "—". */
export const pw = (v: number | null | undefined) => (v === null || v === undefined ? '—' : formatPower(v));
