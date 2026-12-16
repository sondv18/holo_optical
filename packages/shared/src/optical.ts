// SPDX-License-Identifier: GPL-3.0-or-later
// Hàm thuần cho nghiệp vụ kính mắt: độ khúc xạ, kiểm tra thông số đo, trạng thái đơn kính, bảo hành, lãi đơn.
// Phần mềm chỉ GHI NHẬN thông số do người có chuyên môn cung cấp; không chẩn đoán, không tự đề xuất độ kính.

/** Độ lưu số nguyên 0,01 diop: −2,25 D = −225. */
export const POWER_STEP = 25;

/** Hiển thị độ: 0 → "0.00", 125 → "+1.25", −225 → "-2.25". null → "". */
export function formatPower(cdpt: number | null | undefined): string {
  if (cdpt === null || cdpt === undefined) return '';
  if (cdpt === 0) return '0.00';
  const sign = cdpt > 0 ? '+' : '-';
  return sign + (Math.abs(cdpt) / 100).toFixed(2);
}

/** Đọc độ người dùng gõ: "-2.25", "−2,25", "+1", "plano", "pl" → số 0,01 D; sai bước 0,25 hoặc không đọc được → null. */
export function parsePower(input: string | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const s = input.trim().toLowerCase().replace(/−/g, '-').replace(',', '.');
  if (!s) return null;
  if (s === 'pl' || s === 'plano') return 0;
  if (!/^[+-]?\d{1,2}(\.\d{1,2})?$/.test(s)) return null;
  const v = Math.round(Number(s) * 100);
  if (!Number.isFinite(v) || v % POWER_STEP !== 0) return null;
  return v === 0 ? 0 : v;
}

/** PD lưu 0,1 mm: 63,5 mm = 635. */
export function formatPd(x10: number | null | undefined): string {
  if (x10 === null || x10 === undefined) return '';
  return (x10 / 10).toFixed(x10 % 10 === 0 ? 0 : 1);
}
export function parsePd(input: string | null | undefined): number | null {
  if (!input) return null;
  const s = input.trim().replace(',', '.');
  if (!/^\d{2}(\.\d)?$/.test(s)) return null;
  return Math.round(Number(s) * 10);
}

export interface EyeRx {
  sph: number | null;
  cyl: number | null;
  axis: number | null;
  add: number | null;
}

export const RX_LIMITS = {
  sph: { min: -3000, max: 3000 },
  cyl: { min: -1000, max: 1000 },
  add: { min: 50, max: 400 },
  axis: { min: 1, max: 180 },
  pdX10: { min: 400, max: 800 },
  monoPdX10: { min: 200, max: 400 },
} as const;

export interface RxIssue {
  field: string;
  message: string;
}

/**
 * Kiểm tra thông số MỘT mắt (BR-10): bước 0,25 D; giới hạn; có độ loạn (CYL ≠ 0) thì bắt buộc trục 1..180;
 * không có độ loạn thì không được ghi trục; ADD (nếu có) dương 0,50..4,00.
 */
export function validateEye(eye: EyeRx, prefix: string): RxIssue[] {
  const out: RxIssue[] = [];
  const step = (v: number | null, f: string) => {
    if (v !== null && v % POWER_STEP !== 0) out.push({ field: `${prefix}.${f}`, message: 'Độ phải theo bước 0,25' });
  };
  step(eye.sph, 'sph');
  step(eye.cyl, 'cyl');
  step(eye.add, 'add');
  if (eye.sph !== null && (eye.sph < RX_LIMITS.sph.min || eye.sph > RX_LIMITS.sph.max)) out.push({ field: `${prefix}.sph`, message: 'Độ cầu ngoài giới hạn ±30,00' });
  if (eye.cyl !== null && (eye.cyl < RX_LIMITS.cyl.min || eye.cyl > RX_LIMITS.cyl.max)) out.push({ field: `${prefix}.cyl`, message: 'Độ loạn ngoài giới hạn ±10,00' });
  if (eye.add !== null && (eye.add < RX_LIMITS.add.min || eye.add > RX_LIMITS.add.max)) out.push({ field: `${prefix}.add`, message: 'Độ cộng thêm (ADD) phải từ +0,50 đến +4,00' });
  const hasCyl = eye.cyl !== null && eye.cyl !== 0;
  if (hasCyl && (eye.axis === null || !Number.isInteger(eye.axis) || eye.axis < RX_LIMITS.axis.min || eye.axis > RX_LIMITS.axis.max)) {
    out.push({ field: `${prefix}.axis`, message: 'Có độ loạn thì phải có trục từ 1 đến 180' });
  }
  if (!hasCyl && eye.axis !== null) out.push({ field: `${prefix}.axis`, message: 'Không có độ loạn thì không ghi trục' });
  return out;
}

export function validatePd(pdX10: number | null, pdOdX10: number | null = null, pdOsX10: number | null = null): RxIssue[] {
  const out: RxIssue[] = [];
  if (pdX10 !== null && (pdX10 < RX_LIMITS.pdX10.min || pdX10 > RX_LIMITS.pdX10.max)) out.push({ field: 'pd', message: 'Khoảng cách đồng tử (PD) phải từ 40 đến 80 mm' });
  for (const [v, f] of [
    [pdOdX10, 'pdOd'],
    [pdOsX10, 'pdOs'],
  ] as const) {
    if (v !== null && (v < RX_LIMITS.monoPdX10.min || v > RX_LIMITS.monoPdX10.max)) out.push({ field: f, message: 'PD từng mắt phải từ 20 đến 40 mm' });
  }
  if (pdX10 !== null && pdOdX10 !== null && pdOsX10 !== null && pdOdX10 + pdOsX10 !== pdX10) {
    out.push({ field: 'pd', message: 'PD tổng phải bằng PD mắt phải + PD mắt trái' });
  }
  return out;
}

export function eyeIsEmpty(e: EyeRx): boolean {
  return e.sph === null && e.cyl === null && e.axis === null && e.add === null;
}

/** Tròng có sẵn khớp độ của mắt khi cùng độ cầu và cùng độ loạn (null coi như 0). */
export function lensMatches(eye: EyeRx, lensSph: number | null, lensCyl: number | null): boolean {
  return (eye.sph ?? 0) === (lensSph ?? 0) && (eye.cyl ?? 0) === (lensCyl ?? 0);
}

// ---------------- Đơn kính
export const GLASSES_STATUSES = ['quote', 'waiting_lens', 'fitting', 'checking', 'ready', 'delivered', 'cancelled'] as const;
export type GlassesStatus = (typeof GLASSES_STATUSES)[number];

export const GLASSES_STATUS_LABEL: Record<GlassesStatus, string> = {
  quote: 'Báo giá',
  waiting_lens: 'Chờ tròng',
  fitting: 'Đang lắp',
  checking: 'Kiểm tra',
  ready: 'Chờ lấy',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
};

/** Chuyển trạng thái hợp lệ (BR-14). Các bước khác chỉ đi qua chứng từ riêng (làm lại, hủy). */
const TRANSITIONS: Record<GlassesStatus, GlassesStatus[]> = {
  quote: ['waiting_lens', 'fitting', 'cancelled'],
  waiting_lens: ['fitting', 'cancelled'],
  fitting: ['checking', 'waiting_lens', 'cancelled'],
  checking: ['ready', 'fitting', 'waiting_lens', 'cancelled'],
  ready: ['delivered', 'fitting', 'waiting_lens', 'cancelled'],
  delivered: [],
  cancelled: [],
};
export function canTransition(from: GlassesStatus, to: GlassesStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** Cọc tối thiểu theo % tổng đơn, làm tròn lên đến đồng. */
export function minDeposit(totalMinor: number, pct: number): number {
  return Math.ceil((totalMinor * pct) / 100);
}

/** Cộng tháng cho ngày lịch YYYY-MM-DD; ngày không có trong tháng đích lấy ngày cuối tháng (31/01 + 1 tháng = 28|29/02). */
export function addMonthsIso(iso: string, months: number): string {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7)) - 1 + months;
  const d = Number(iso.slice(8, 10));
  const ty = y + Math.floor(m / 12);
  const tm = ((m % 12) + 12) % 12;
  const last = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${String(ty).padStart(4, '0')}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d, last)).padStart(2, '0')}`;
}

/** Còn bảo hành khi ngày phát sinh ≤ ngày hết hạn bảo hành (BR-20). */
export function inWarranty(until: string | null, today: string): boolean {
  return !!until && today <= until;
}

export interface OrderProfitInput {
  totalMinor: number;
  itemCostsMinor: number[];
  extraCostMinor: number;
  warrantyCostMinor: number;
  feeMinor: number;
}
/** Lãi đơn kính (BR-22) = doanh thu (tổng đơn + phí sửa) − giá vốn từng dòng − chi phí làm lại − chi phí bảo hành. */
export function orderProfit(i: OrderProfitInput): { revenueMinor: number; costMinor: number; profitMinor: number } {
  const revenue = i.totalMinor + i.feeMinor;
  const cost = i.itemCostsMinor.reduce((a, b) => a + b, 0) + i.extraCostMinor + i.warrantyCostMinor;
  return { revenueMinor: revenue, costMinor: cost, profitMinor: revenue - cost };
}
