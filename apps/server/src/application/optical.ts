// SPDX-License-Identifier: GPL-3.0-or-later
// Nghiệp vụ cửa hàng kính: kết quả đo mắt theo lần, đơn kính (gọng + tròng), gia công lắp tròng, đặt tròng NCC,
// thu cọc / thu phần còn lại, kiểm tra thành phẩm, làm lại, bảo hành, nhắc khám lại, lãi từng đơn.
// Phần mềm chỉ ghi nhận thông số do người có chuyên môn cung cấp; không chẩn đoán, không tự đề xuất độ kính (BR-09).
import {
  addMonthsIso,
  canTransition,
  eyeIsEmpty,
  GLASSES_STATUS_LABEL,
  inWarranty,
  isoToday,
  lensMatches,
  lineGross,
  minDeposit,
  normalizeSearch,
  orderProfit,
  ratioBp,
  validateEye,
  validatePd,
  type EyeRx,
  type ExamInput,
  type GlassesItemInput,
  type GlassesOrderInput,
  type GlassesPayInput,
  type GlassesStatus,
} from '@optical/shared';
import type { z } from 'zod';
import type { GlassesCancelInput, GlassesQcInput, LensReceiveInput, RecheckContactInput, WarrantyClaimInput } from '@optical/shared';
import type { Row } from '../db/database.ts';
import { permOrApproval, requirePerm, type Actor, type AppContext } from '../core/context.ts';
import { AppError, badRequest, conflict, forbidden, notFound } from '../core/errors.ts';
import { uuidv7 } from '../core/ids.ts';
import { getCustomer } from './partners.ts';
import { discountApproval } from './sales.ts';
import { requireOpenShift } from './shifts.ts';
import { defaultWarehouseId, getBalance, postMovement, todayIso } from './stock.ts';

const today = (ctx: AppContext) => todayIso(ctx);
const setting = <T>(ctx: AppContext, k: string, d: T) => ctx.getSetting<T>(k, d);

function idem<T>(ctx: AppContext, key: string, scope: string, fn: () => T): T {
  if (!key || key.length < 8) throw badRequest('Thiếu Idempotency-Key');
  const prev = ctx.db.get<Row>('SELECT result_json FROM idempotency_keys WHERE key = ? AND scope = ?', key, scope);
  if (prev) return JSON.parse(prev.result_json) as T;
  const r = fn();
  ctx.db.run('INSERT INTO idempotency_keys(key, scope, result_json, created_at) VALUES (?,?,?,?)', key, scope, JSON.stringify(r ?? null), ctx.now());
  return r;
}

// ======================================================================================== Kết quả đo mắt
function eyeOf(i: ExamInput['od']): EyeRx {
  return { sph: i.sph ?? null, cyl: i.cyl ?? null, axis: i.axis ?? null, add: i.add ?? null };
}

/** BR-10: kiểm tra thông số đo; trả lỗi 422 kèm danh sách trường sai. */
export function assertValidRx(input: ExamInput): void {
  const od = eyeOf(input.od);
  const os = eyeOf(input.os);
  if (eyeIsEmpty(od) && eyeIsEmpty(os)) throw badRequest('Cần ghi thông số ít nhất một mắt');
  const issues = [...validateEye(od, 'od'), ...validateEye(os, 'os'), ...validatePd(input.pdX10 ?? null, input.pdOdX10 ?? null, input.pdOsX10 ?? null)];
  if (issues.length) throw new AppError(422, 'RX_INVALID', issues[0]!.message, { issues });
}

function examDto(r: Row) {
  const eye = (p: 'od' | 'os') => ({ sph: r[`${p}_sph`], cyl: r[`${p}_cyl`], axis: r[`${p}_axis`], add: r[`${p}_add`], va: r[`${p}_va`] }) as EyeRx & { va: string | null };
  return {
    id: r.id as string,
    examNo: r.exam_no as string,
    customerId: r.customer_id as string,
    customerName: (r.customer_name ?? null) as string | null,
    examAt: r.exam_at as number,
    source: r.source as 'in_store' | 'external',
    examinerName: r.examiner_name as string,
    od: eye('od'),
    os: eye('os'),
    pdX10: r.pd_x10 as number | null,
    pdOdX10: r.pd_od_x10 as number | null,
    pdOsX10: r.pd_os_x10 as number | null,
    note: r.note as string | null,
    recheckDate: r.recheck_date as string | null,
    status: r.status as 'valid' | 'voided',
    voidReason: r.void_reason as string | null,
    voidedAt: r.voided_at as number | null,
    supersedesId: r.supersedes_id as string | null,
    createdBy: (r.created_by_name ?? null) as string | null,
    createdAt: r.created_at as number,
  };
}
export type ExamDto = ReturnType<typeof examDto>;

const EXAM_SELECT = `SELECT e.*, c.name AS customer_name, u.full_name AS created_by_name FROM eye_exams e
  JOIN customers c ON c.id = e.customer_id JOIN users u ON u.id = e.created_by`;

export function getExam(ctx: AppContext, id: string): ExamDto {
  const r = ctx.db.get<Row>(`${EXAM_SELECT} WHERE e.id = ? AND e.store_id = ?`, id, ctx.storeId());
  if (!r) throw notFound('Kết quả đo');
  return examDto(r);
}

export function listExams(ctx: AppContext, customerId: string): ExamDto[] {
  return ctx.db.all<Row>(`${EXAM_SELECT} WHERE e.customer_id = ? AND e.store_id = ? ORDER BY e.exam_at DESC, e.created_at DESC`, customerId, ctx.storeId()).map(examDto);
}

/**
 * Ghi một lần đo (BR-08..BR-11). Kết quả đo không sửa: muốn đính chính thì ghi bản mới với `supersedesId`
 * + lý do, bản cũ chuyển "đã hủy" và vẫn nằm trong lịch sử.
 */
export function recordExam(ctx: AppContext, actor: Actor, input: ExamInput, idempotencyKey: string): ExamDto {
  requirePerm(actor, 'exams.write');
  assertValidRx(input);
  const id = ctx.db.tx(() =>
    idem(ctx, idempotencyKey, 'eye_exam', () => {
      getCustomer(ctx, input.customerId);
      const now = ctx.now();
      const examAt = input.examAt ?? now;
      if (examAt > now + 5 * 60_000) throw badRequest('Ngày đo không được ở tương lai');
      if (input.supersedesId) {
        const old = ctx.db.get<Row>('SELECT * FROM eye_exams WHERE id = ? AND store_id = ?', input.supersedesId, ctx.storeId());
        if (!old || old.customer_id !== input.customerId) throw badRequest('Bản đo cần đính chính không thuộc khách này');
        if (old.status !== 'valid') throw conflict('EXAM_VOIDED', 'Bản đo cần đính chính đã bị hủy');
        if (!input.supersedeReason?.trim()) throw badRequest('Cần lý do đính chính kết quả đo');
        ctx.db.run("UPDATE eye_exams SET status = 'voided', void_reason = ?, voided_by = ?, voided_at = ? WHERE id = ?", input.supersedeReason, actor.userId, now, old.id);
      }
      const examId = uuidv7();
      const recheck = addMonthsIso(isoToday(examAt, ctx.tz()), setting(ctx, 'recheckMonths', 12));
      const e = (x: ExamInput['od']) => [x.sph ?? null, x.cyl ?? null, x.cyl ? (x.axis ?? null) : null, x.add ?? null, x.va ?? null];
      ctx.db.run(
        `INSERT INTO eye_exams(id, store_id, customer_id, exam_no, exam_at, source, examiner_name, examiner_user_id,
           od_sph, od_cyl, od_axis, od_add, od_va, os_sph, os_cyl, os_axis, os_add, os_va, pd_x10, pd_od_x10, pd_os_x10,
           note, recheck_date, supersedes_id, created_by, created_at, idempotency_key)
         VALUES (?,?,?,?,?,?,?,?, ?,?,?,?,?, ?,?,?,?,?, ?,?,?, ?,?,?,?,?,?)`,
        examId,
        ctx.storeId(),
        input.customerId,
        ctx.nextDocNo('DO', examAt),
        examAt,
        input.source,
        input.examinerName,
        input.source === 'in_store' ? actor.userId : null,
        ...e(input.od),
        ...e(input.os),
        input.pdX10 ?? null,
        input.pdOdX10 ?? null,
        input.pdOsX10 ?? null,
        input.note ?? null,
        recheck,
        input.supersedesId ?? null,
        actor.userId,
        now,
        idempotencyKey,
      );
      ctx.audit(actor, 'exam.record', 'eye_exam', examId, { customerId: input.customerId, supersedes: input.supersedesId ?? null });
      return examId;
    }),
  );
  return getExam(ctx, id);
}

export function voidExam(ctx: AppContext, actor: Actor, id: string, reason: string): ExamDto {
  requirePerm(actor, 'exams.write');
  ctx.db.tx(() => {
    const r = ctx.db.get<Row>('SELECT status FROM eye_exams WHERE id = ? AND store_id = ?', id, ctx.storeId());
    if (!r) throw notFound('Kết quả đo');
    if (r.status !== 'valid') throw conflict('EXAM_VOIDED', 'Kết quả đo đã bị hủy');
    ctx.db.run("UPDATE eye_exams SET status = 'voided', void_reason = ?, voided_by = ?, voided_at = ? WHERE id = ?", reason, actor.userId, ctx.now(), id);
    ctx.audit(actor, 'exam.void', 'eye_exam', id, { reason });
  });
  return getExam(ctx, id);
}

// ======================================================================================== Đơn kính
type Item = Row;

function loadOrder(ctx: AppContext, id: string): Row {
  const r = ctx.db.get<Row>('SELECT * FROM glasses_orders WHERE id = ? AND store_id = ?', id, ctx.storeId());
  if (!r) throw notFound('Đơn kính');
  return r;
}

function event(ctx: AppContext, actor: Actor, orderId: string, action: string, from: string | null, to: string | null, note?: string | null, approverId?: string | null) {
  ctx.db.run(
    'INSERT INTO glasses_order_events(id, order_id, action, from_status, to_status, note, actor_id, approver_id, created_at) VALUES (?,?,?,?,?,?,?,?,?)',
    uuidv7(),
    orderId,
    action,
    from,
    to,
    note ?? null,
    actor.userId,
    approverId ?? null,
    ctx.now(),
  );
}

function setStatus(ctx: AppContext, actor: Actor, o: Row, to: GlassesStatus, action: string, note?: string | null, approverId?: string | null) {
  const from = o.status as GlassesStatus;
  if (from !== to && !canTransition(from, to)) {
    throw conflict('INVALID_STATUS', `Không chuyển được đơn từ "${GLASSES_STATUS_LABEL[from]}" sang "${GLASSES_STATUS_LABEL[to]}"`, { from, to });
  }
  ctx.db.run('UPDATE glasses_orders SET status = ?, updated_at = ?, version = version + 1 WHERE id = ?', to, ctx.now(), o.id);
  event(ctx, actor, o.id, action, from, to, note, approverId);
  ctx.audit(actor, `glasses.${action}`, 'glasses_order', o.id, { from, to, note: note ?? null }, approverId);
  o.status = to;
}

interface ResolvedItem {
  input: GlassesItemInput;
  variantId: string | null;
  factor: number;
  description: string;
  sph: number | null;
  cyl: number | null;
  lensIndex: string | null;
  lensCoating: string | null;
  lineTotal: number;
}

/** Kiểm tra từng dòng đơn kính (BR-12, BR-13), tính thành tiền. */
function resolveItems(ctx: AppContext, items: GlassesItemInput[], exam: Row | null): ResolvedItem[] {
  return items.map((it, idx) => {
    const n = idx + 1;
    let variantId: string | null = null;
    let factor = 1;
    let description = it.description?.trim() || '';
    let sph: number | null = null;
    let cyl: number | null = null;
    let lensIndex = it.lensIndex ?? null;
    let lensCoating = it.lensCoating ?? null;
    if (it.kind === 'lens' && !it.eye) throw badRequest(`Dòng ${n}: tròng phải chọn mắt phải (OD) hoặc mắt trái (OS)`);
    if (it.kind === 'lens') {
      if (!exam) throw new AppError(409, 'EXAM_REQUIRED', 'Đơn có tròng cần gắn kết quả đo còn hiệu lực của khách');
      const e = it.eye as 'od' | 'os';
      if (exam[`${e}_sph`] === null && exam[`${e}_cyl`] === null) throw badRequest(`Dòng ${n}: kết quả đo không có thông số mắt ${e === 'od' ? 'phải' : 'trái'}`);
      sph = exam[`${e}_sph`];
      cyl = exam[`${e}_cyl`];
    }
    if (it.source === 'stock') {
      if (!it.productUnitId) throw badRequest(`Dòng ${n}: chọn hàng trong kho`);
      const pu = ctx.db.get<Row>(
        `SELECT pu.factor, pu.variant_id, p.name, p.optical_kind, p.track_lots, p.track_inventory, p.sph_cdpt, p.cyl_cdpt, p.lens_index, p.lens_coating, p.active
         FROM product_units pu JOIN product_variants v ON v.id = pu.variant_id JOIN products p ON p.id = v.product_id WHERE pu.id = ? AND p.store_id = ?`,
        it.productUnitId,
        ctx.storeId(),
      );
      if (!pu || !pu.active) throw badRequest(`Dòng ${n}: hàng không tồn tại hoặc ngừng bán`);
      if (pu.track_lots) throw badRequest(`Dòng ${n}: "${pu.name}" quản lý theo lô (kính áp tròng, nước ngâm), bán ở màn Bán hàng`);
      if (it.kind === 'frame' && pu.optical_kind !== 'frame' && pu.optical_kind !== 'sunglasses') throw badRequest(`Dòng ${n}: "${pu.name}" không phải gọng kính`);
      if (it.kind === 'lens') {
        if (pu.optical_kind !== 'lens') throw badRequest(`Dòng ${n}: "${pu.name}" không phải tròng kính`);
        // BR-13: tròng có sẵn phải đúng độ cầu / độ loạn của mắt trên kết quả đo.
        if (!lensMatches({ sph, cyl, axis: null, add: null }, pu.sph_cdpt, pu.cyl_cdpt)) {
          throw new AppError(409, 'LENS_POWER_MISMATCH', `Dòng ${n}: tròng "${pu.name}" không đúng độ của mắt ${it.eye === 'od' ? 'phải' : 'trái'}`, {
            line: n,
            eye: it.eye,
          });
        }
        lensIndex = pu.lens_index;
        lensCoating = pu.lens_coating;
      }
      if (pu.factor !== 1) throw badRequest(`Dòng ${n}: chọn đơn vị cơ sở của "${pu.name}"`);
      variantId = pu.variant_id;
      factor = pu.factor;
      description = description || pu.name;
    } else if (it.source === 'supplier') {
      if (it.kind !== 'lens' && it.kind !== 'frame') throw badRequest(`Dòng ${n}: chỉ gọng / tròng mới đặt nhà cung cấp`);
      if (!it.supplierId) throw badRequest(`Dòng ${n}: chọn nhà cung cấp để đặt hàng`);
      if (!ctx.db.get('SELECT 1 FROM suppliers WHERE id = ? AND store_id = ?', it.supplierId, ctx.storeId())) throw badRequest(`Dòng ${n}: nhà cung cấp không tồn tại`);
      if (it.kind === 'lens' && !lensIndex) throw badRequest(`Dòng ${n}: tròng đặt hàng cần chiết suất`);
      if (!description) description = it.kind === 'lens' ? `Tròng ${lensIndex}${lensCoating ? ' ' + lensCoating : ''}` : 'Gọng đặt hàng';
    } else if (it.kind === 'frame' || it.kind === 'lens') {
      throw badRequest(`Dòng ${n}: gọng / tròng phải lấy từ kho hoặc đặt nhà cung cấp`);
    }
    if (!description) throw badRequest(`Dòng ${n}: cần mô tả`);
    return { input: it, variantId, factor, description, sph, cyl, lensIndex, lensCoating, lineTotal: lineGross(it.qtyMilli, it.unitPriceMinor) };
  });
}

function validExamFor(ctx: AppContext, examId: string | null | undefined, customerId: string): Row | null {
  if (!examId) return null;
  const e = ctx.db.get<Row>('SELECT * FROM eye_exams WHERE id = ? AND store_id = ?', examId, ctx.storeId());
  if (!e || e.customer_id !== customerId) throw badRequest('Kết quả đo không thuộc khách này');
  if (e.status !== 'valid') throw new AppError(409, 'EXAM_VOIDED', 'Kết quả đo đã bị hủy, hãy chọn bản đo khác');
  return e;
}

function writeQuote(ctx: AppContext, actor: Actor, orderId: string | null, input: GlassesOrderInput, approvalToken?: string | null): string {
  getCustomer(ctx, input.customerId);
  const exam = validExamFor(ctx, input.examId, input.customerId);
  const items = resolveItems(ctx, input.items, exam);
  const subtotal = items.reduce((a, i) => a + i.lineTotal, 0);
  if (input.discountMinor > subtotal) throw badRequest('Giảm giá lớn hơn tổng tiền');
  let approver: string | null = null;
  if (input.discountMinor > 0) {
    // BR-25: giảm giá phải có lý do và trong hạn mức vai trò (vượt hạn mức cần PIN quản lý).
    if (!input.discountReason?.trim()) throw badRequest('Cần ghi lý do giảm giá');
    approver = discountApproval(
      ctx,
      actor,
      approvalToken,
      (l) => (l.orderBp === null || ratioBp(input.discountMinor, subtotal) <= l.orderBp) && (l.maxOrderMinor === null || input.discountMinor <= l.maxOrderMinor),
      'Giảm giá vượt hạn mức, cần quản lý duyệt',
    );
  }
  const total = subtotal - input.discountMinor;
  const now = ctx.now();
  const rx = (p: 'od' | 'os') => (exam ? [exam[`${p}_sph`], exam[`${p}_cyl`], exam[`${p}_axis`], exam[`${p}_add`]] : [null, null, null, null]);
  let id = orderId;
  if (!id) {
    id = uuidv7();
    ctx.db.run(
      `INSERT INTO glasses_orders(id, store_id, order_no, customer_id, exam_id, status, od_sph, od_cyl, od_axis, od_add, os_sph, os_cyl, os_axis, os_add, pd_x10,
         subtotal_minor, discount_minor, discount_reason, total_minor, due_at, note, created_by, created_at, updated_at)
       VALUES (?,?,?,?,?,'quote',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      id,
      ctx.storeId(),
      ctx.nextDocNo('DK'),
      input.customerId,
      exam?.id ?? null,
      ...rx('od'),
      ...rx('os'),
      exam?.pd_x10 ?? null,
      subtotal,
      input.discountMinor,
      input.discountReason ?? null,
      total,
      input.dueAt ?? null,
      input.note ?? null,
      actor.userId,
      now,
      now,
    );
    event(ctx, actor, id, 'create', null, 'quote', null, approver);
  } else {
    ctx.db.run(
      `UPDATE glasses_orders SET customer_id = ?, exam_id = ?, od_sph = ?, od_cyl = ?, od_axis = ?, od_add = ?, os_sph = ?, os_cyl = ?, os_axis = ?, os_add = ?, pd_x10 = ?,
         subtotal_minor = ?, discount_minor = ?, discount_reason = ?, total_minor = ?, due_at = ?, note = ?, updated_at = ?, version = version + 1 WHERE id = ?`,
      input.customerId,
      exam?.id ?? null,
      ...rx('od'),
      ...rx('os'),
      exam?.pd_x10 ?? null,
      subtotal,
      input.discountMinor,
      input.discountReason ?? null,
      total,
      input.dueAt ?? null,
      input.note ?? null,
      now,
      id,
    );
    ctx.db.run('DELETE FROM glasses_order_items WHERE order_id = ?', id);
    event(ctx, actor, id, 'edit_quote', 'quote', 'quote', null, approver);
  }
  items.forEach((i, idx) => {
    ctx.db.run(
      `INSERT INTO glasses_order_items(id, order_id, line_no, kind, eye, source, variant_id, supplier_id, description, lens_index, lens_coating, sph_cdpt, cyl_cdpt,
         qty_milli, unit_price_minor, line_total_minor, unit_cost_minor, cost_minor)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      uuidv7(),
      id,
      idx + 1,
      i.input.kind,
      i.input.kind === 'lens' ? i.input.eye : null,
      i.input.source,
      i.variantId,
      i.input.source === 'supplier' ? i.input.supplierId : null,
      i.description,
      i.lensIndex,
      i.lensCoating,
      i.sph,
      i.cyl,
      i.input.qtyMilli,
      i.input.unitPriceMinor,
      i.lineTotal,
      i.input.unitCostMinor ?? 0,
      i.input.source === 'supplier' ? Math.round(((i.input.unitCostMinor ?? 0) * i.input.qtyMilli) / 1000) : 0,
    );
  });
  ctx.audit(actor, orderId ? 'glasses.edit_quote' : 'glasses.create', 'glasses_order', id, { total, discount: input.discountMinor, reason: input.discountReason ?? null }, approver);
  return id;
}

export function createOrder(ctx: AppContext, actor: Actor, input: GlassesOrderInput, approvalToken?: string | null) {
  requirePerm(actor, 'glasses.create');
  const id = ctx.db.tx(() => writeQuote(ctx, actor, null, input, approvalToken));
  return getOrder(ctx, id);
}

/** BR-15: chỉ sửa được đơn ở trạng thái Báo giá; đơn đã chốt điều chỉnh qua làm lại / bảo hành / hủy. */
export function updateQuote(ctx: AppContext, actor: Actor, id: string, input: GlassesOrderInput, approvalToken?: string | null) {
  requirePerm(actor, 'glasses.create');
  ctx.db.tx(() => {
    const o = loadOrder(ctx, id);
    if (o.status !== 'quote') throw conflict('ORDER_LOCKED', 'Đơn kính đã chốt, không sửa được. Dùng làm lại, bảo hành hoặc hủy đơn.');
    writeQuote(ctx, actor, id, input, approvalToken);
  });
  return getOrder(ctx, id);
}

function recordPayment(ctx: AppContext, actor: Actor, o: Row, kind: 'deposit' | 'balance' | 'fee' | 'refund', p: GlassesPayInput, key: string, approverId?: string | null) {
  const shift = requireOpenShift(ctx);
  const amount = kind === 'refund' ? -p.amountMinor : p.amountMinor;
  const id = uuidv7();
  ctx.db.run(
    'INSERT INTO glasses_payments(id, store_id, order_id, doc_no, shift_id, kind, method, amount_minor, note, created_by, approver_id, created_at, idempotency_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
    id,
    ctx.storeId(),
    o.id,
    ctx.nextDocNo(kind === 'refund' ? 'HC' : 'TK'),
    shift.id,
    kind,
    p.method,
    amount,
    p.note ?? null,
    actor.userId,
    approverId ?? null,
    ctx.now(),
    key,
  );
  if (kind !== 'fee') ctx.db.run('UPDATE glasses_orders SET paid_minor = paid_minor + ?, updated_at = ? WHERE id = ?', amount, ctx.now(), o.id);
  o.paid_minor = (o.paid_minor as number) + (kind !== 'fee' ? amount : 0);
  ctx.audit(actor, `glasses.payment.${kind}`, 'glasses_order', o.id, { amount, method: p.method }, approverId);
  ctx.touchTxnTime(ctx.now());
}

function issueStock(ctx: AppContext, o: Row, it: Item, sign: 1 | -1): number {
  const wh = defaultWarehouseId(ctx);
  const base = it.qty_milli as number;
  const prod = ctx.db.get<Row>('SELECT p.track_inventory, p.name FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.id = ?', it.variant_id)!;
  if (!prod.track_inventory) return 0;
  if (sign === 1) {
    const bal = getBalance(ctx, wh, it.variant_id);
    if (bal.qty < base && !ctx.getSetting<boolean>('allowNegativeStock', false)) {
      throw new AppError(409, 'INSUFFICIENT_STOCK', `"${prod.name}" không đủ tồn kho`, { variantId: it.variant_id, availableMilli: bal.qty, needMilli: base });
    }
  }
  const r = postMovement(ctx, {
    warehouseId: wh,
    variantId: it.variant_id,
    type: sign === 1 ? 'glasses_issue' : 'glasses_return',
    sourceType: 'glasses_order',
    sourceId: o.id,
    qtyDeltaMilli: -sign * base,
    inValueMinor: sign === -1 ? Math.round((it.unit_cost_minor * base) / 1000) : undefined,
  });
  return r.unitCostMinor;
}

function createLensOrder(ctx: AppContext, actor: Actor, o: Row, it: Item, reason: 'initial' | 'remake' | 'warranty'): string {
  const id = uuidv7();
  ctx.db.run(
    `INSERT INTO lens_orders(id, store_id, lens_order_no, supplier_id, glasses_order_id, item_id, reason, status, description, eye, sph_cdpt, cyl_cdpt, lens_index, lens_coating,
       qty_milli, cost_minor, ordered_by, ordered_at) VALUES (?,?,?,?,?,?,?,'ordered',?,?,?,?,?,?,?,?,?,?)`,
    id,
    ctx.storeId(),
    ctx.nextDocNo('DT'),
    it.supplier_id,
    o.id,
    it.id,
    reason,
    it.description,
    it.eye,
    it.sph_cdpt,
    it.cyl_cdpt,
    it.lens_index,
    it.lens_coating,
    it.qty_milli,
    it.cost_minor,
    actor.userId,
    ctx.now(),
  );
  ctx.audit(actor, 'lens_order.create', 'lens_order', id, { glassesOrderId: o.id, reason });
  return id;
}

/**
 * Chốt đơn (BR-16, BR-17): thu cọc tối thiểu, trừ kho gọng / tròng có sẵn, tạo phiếu đặt tròng NCC.
 * Có dòng đặt hàng ⇒ Chờ tròng; không ⇒ Đang lắp.
 */
export function confirmOrder(
  ctx: AppContext,
  actor: Actor,
  id: string,
  input: { expectedVersion: number; deposit?: GlassesPayInput | null },
  idempotencyKey: string,
  approvalToken?: string | null,
) {
  requirePerm(actor, 'glasses.create');
  ctx.db.tx(() =>
    idem(ctx, idempotencyKey, 'glasses_confirm', () => {
      const o = loadOrder(ctx, id);
      if (o.status !== 'quote') throw conflict('ORDER_LOCKED', 'Đơn kính đã chốt');
      if (o.version !== input.expectedVersion) throw conflict('VERSION_CONFLICT', 'Đơn đã thay đổi, hãy tải lại');
      const items = ctx.db.all<Item>('SELECT * FROM glasses_order_items WHERE order_id = ? ORDER BY line_no', id);
      if (o.exam_id) validExamFor(ctx, o.exam_id, o.customer_id);
      const need = minDeposit(o.total_minor, setting(ctx, 'minDepositPct', 30));
      const dep = input.deposit?.amountMinor ?? 0;
      if (dep > o.total_minor) throw badRequest('Tiền cọc lớn hơn tổng đơn');
      let approver: string | null = null;
      if (dep < need) {
        approver = permOrApproval(ctx, actor, 'debt.override_limit', approvalToken, `Cọc tối thiểu ${need.toLocaleString('vi-VN')} đ, cần quản lý duyệt để cọc ít hơn`);
      }
      for (const it of items) {
        if (it.source === 'stock' && it.variant_id) {
          const unitCost = issueStock(ctx, o, it, 1);
          ctx.db.run('UPDATE glasses_order_items SET stock_issued = 1, unit_cost_minor = ?, cost_minor = ? WHERE id = ?', unitCost, Math.round((unitCost * it.qty_milli) / 1000), it.id);
        } else if (it.source === 'supplier') {
          createLensOrder(ctx, actor, o, it, 'initial');
        }
      }
      if (dep > 0) recordPayment(ctx, actor, o, 'deposit', input.deposit!, `${idempotencyKey}:dep`, approver);
      ctx.db.run('UPDATE glasses_orders SET confirmed_at = ? WHERE id = ?', ctx.now(), id);
      const to: GlassesStatus = items.some((i) => i.source === 'supplier') ? 'waiting_lens' : 'fitting';
      setStatus(ctx, actor, o, to, 'confirm', dep < need ? `Cọc thấp hơn mức tối thiểu ${need}` : null, approver);
      return { id };
    }),
  );
  return getOrder(ctx, id);
}

export function payOrder(ctx: AppContext, actor: Actor, id: string, input: GlassesPayInput, idempotencyKey: string) {
  requirePerm(actor, 'glasses.create');
  ctx.db.tx(() =>
    idem(ctx, idempotencyKey, 'glasses_pay', () => {
      const o = loadOrder(ctx, id);
      if (o.status === 'quote' || o.status === 'cancelled' || o.status === 'delivered') throw conflict('INVALID_STATUS', 'Chỉ thu thêm tiền cho đơn đã chốt, chưa giao');
      if (o.paid_minor + input.amountMinor > o.total_minor) throw badRequest('Số tiền thu vượt số còn lại của đơn');
      recordPayment(ctx, actor, o, 'deposit', input, idempotencyKey);
      event(ctx, actor, id, 'payment', o.status, o.status, `${input.amountMinor}`);
      return { id };
    }),
  );
  return getOrder(ctx, id);
}

/** Phân công thợ lắp (BR-18): thợ phải là tài khoản đang hoạt động có quyền gia công. */
export function assignTechnician(ctx: AppContext, actor: Actor, id: string, technicianId: string) {
  if (!actor.permissions.has('glasses.workshop') && !actor.permissions.has('glasses.qc')) throw forbidden();
  ctx.db.tx(() => {
    const o = loadOrder(ctx, id);
    if (['quote', 'delivered', 'cancelled'].includes(o.status)) throw conflict('INVALID_STATUS', 'Chỉ phân công đơn đang gia công');
    const u = ctx.db.get<Row>(
      `SELECT u.full_name FROM users u JOIN role_permissions rp ON rp.role_id = u.role_id WHERE u.id = ? AND u.store_id = ? AND u.active = 1 AND rp.permission_id = 'glasses.workshop'`,
      technicianId,
      ctx.storeId(),
    );
    if (!u) throw badRequest('Người được phân công không có quyền gia công lắp kính');
    ctx.db.run('UPDATE glasses_orders SET technician_id = ?, updated_at = ?, version = version + 1 WHERE id = ?', technicianId, ctx.now(), id);
    event(ctx, actor, id, 'assign', o.status, o.status, u.full_name);
    ctx.audit(actor, 'glasses.assign', 'glasses_order', id, { technicianId });
  });
  return getOrder(ctx, id);
}

/** Nhận tròng NCC (BR-17): ghi giá vốn thực; đủ tròng thì đơn chuyển Đang lắp. */
export function receiveLensOrder(ctx: AppContext, actor: Actor, lensOrderId: string, input: z.infer<typeof LensReceiveInput>) {
  requirePerm(actor, 'supplier_orders.manage');
  return ctx.db.tx(() => {
    const lo = ctx.db.get<Row>('SELECT * FROM lens_orders WHERE id = ? AND store_id = ?', lensOrderId, ctx.storeId());
    if (!lo) throw notFound('Phiếu đặt tròng');
    if (lo.status !== 'ordered') throw conflict('LENS_ORDER_CLOSED', 'Phiếu đặt tròng đã nhận hoặc đã hủy');
    const o = loadOrder(ctx, lo.glasses_order_id);
    if (o.status === 'cancelled') throw conflict('INVALID_STATUS', 'Đơn kính đã hủy');
    ctx.db.run("UPDATE lens_orders SET status = 'received', cost_minor = ?, supplier_ref = ?, received_by = ?, received_at = ? WHERE id = ?", input.costMinor, input.supplierRef ?? null, actor.userId, ctx.now(), lensOrderId);
    if (lo.reason === 'initial') {
      ctx.db.run('UPDATE glasses_order_items SET cost_minor = ?, unit_cost_minor = ? WHERE id = ?', input.costMinor, Math.round((input.costMinor * 1000) / lo.qty_milli), lo.item_id);
    } else {
      ctx.db.run('UPDATE glasses_orders SET extra_cost_minor = extra_cost_minor + ? WHERE id = ?', input.costMinor, o.id);
    }
    ctx.audit(actor, 'lens_order.receive', 'lens_order', lensOrderId, { cost: input.costMinor });
    event(ctx, actor, o.id, 'lens_received', o.status, o.status, lo.lens_order_no);
    const open = ctx.db.get<Row>("SELECT COUNT(*) AS n FROM lens_orders WHERE glasses_order_id = ? AND status = 'ordered'", o.id)!.n as number;
    if (open === 0 && o.status === 'waiting_lens') setStatus(ctx, actor, o, 'fitting', 'lens_ready');
    return { id: lensOrderId, orderId: o.id, orderStatus: o.status as GlassesStatus };
  });
}

/** Thợ báo lắp xong (BR-18): đơn Đang lắp → Kiểm tra; ghi người lắp. */
export function markFitted(ctx: AppContext, actor: Actor, id: string, note?: string | null) {
  requirePerm(actor, 'glasses.workshop');
  ctx.db.tx(() => {
    const o = loadOrder(ctx, id);
    if (o.status !== 'fitting') throw conflict('INVALID_STATUS', 'Đơn không ở trạng thái Đang lắp');
    if (o.technician_id && o.technician_id !== actor.userId && actor.role !== 'admin' && actor.role !== 'manager') {
      throw forbidden('Đơn đã phân công cho thợ khác');
    }
    ctx.db.run('UPDATE glasses_orders SET fitted_by = ?, technician_id = COALESCE(technician_id, ?) WHERE id = ?', actor.userId, actor.userId, id);
    setStatus(ctx, actor, o, 'checking', 'fitted', note ?? null);
  });
  return getOrder(ctx, id);
}

/**
 * Kiểm tra thành phẩm (BR-19): người kiểm tra khác người lắp (trừ Quản trị). Đạt ⇒ Chờ lấy.
 * Không đạt ⇒ bắt buộc lý do; lắp lại hoặc làm lại tròng (tròng hỏng tính vào chi phí làm lại của đơn).
 */
export function qcOrder(ctx: AppContext, actor: Actor, id: string, input: z.infer<typeof GlassesQcInput>) {
  requirePerm(actor, 'glasses.qc');
  ctx.db.tx(() => {
    const o = loadOrder(ctx, id);
    if (o.status !== 'checking') throw conflict('INVALID_STATUS', 'Đơn không ở trạng thái Kiểm tra');
    if (o.fitted_by === actor.userId && actor.role !== 'admin') throw conflict('QC_SAME_PERSON', 'Người kiểm tra phải khác người lắp kính');
    if (input.pass) {
      setStatus(ctx, actor, o, 'ready', 'qc_pass', input.reason ?? null);
      return;
    }
    if (!input.reason?.trim()) throw badRequest('Không đạt thì phải ghi lý do');
    const redo = input.redo ?? 'refit';
    ctx.db.run('UPDATE glasses_orders SET remake_count = remake_count + 1 WHERE id = ?', id);
    if (redo === 'refit') {
      setStatus(ctx, actor, o, 'fitting', 'qc_fail_refit', input.reason);
      return;
    }
    const eyes = input.eyes?.length ? input.eyes : ['od', 'os'];
    const lenses = ctx.db.all<Item>(`SELECT * FROM glasses_order_items WHERE order_id = ? AND kind = 'lens' AND eye IN (${eyes.map(() => '?').join(',')})`, id, ...eyes);
    if (!lenses.length) throw badRequest('Đơn không có tròng của mắt đã chọn');
    let extra = 0;
    let waiting = false;
    for (const it of lenses) {
      // Tròng bị hỏng: chi phí tròng cũ tính vào chi phí làm lại.
      extra += it.cost_minor;
      if (it.source === 'stock' && it.variant_id) {
        const unitCost = issueStock(ctx, o, it, 1);
        ctx.db.run('UPDATE glasses_order_items SET unit_cost_minor = ?, cost_minor = ? WHERE id = ?', unitCost, Math.round((unitCost * it.qty_milli) / 1000), it.id);
      } else if (it.source === 'supplier') {
        createLensOrder(ctx, actor, o, it, 'remake');
        waiting = true;
      }
    }
    ctx.db.run('UPDATE glasses_orders SET extra_cost_minor = extra_cost_minor + ? WHERE id = ?', extra, id);
    setStatus(ctx, actor, o, waiting ? 'waiting_lens' : 'fitting', 'qc_fail_remake', input.reason);
  });
  return getOrder(ctx, id);
}

/** Giao kính (BR-21): thu đủ phần còn lại; ghi hạn bảo hành gọng / tròng tính từ ngày giao. */
export function deliverOrder(ctx: AppContext, actor: Actor, id: string, payments: GlassesPayInput[], idempotencyKey: string) {
  requirePerm(actor, 'glasses.create');
  ctx.db.tx(() =>
    idem(ctx, idempotencyKey, 'glasses_deliver', () => {
      const o = loadOrder(ctx, id);
      if (o.status !== 'ready') throw conflict('INVALID_STATUS', 'Chỉ giao kính khi đơn ở trạng thái Chờ lấy');
      const pay = payments.reduce((a, p) => a + p.amountMinor, 0);
      const remain = o.total_minor - o.paid_minor;
      if (pay !== remain) throw new AppError(409, 'BALANCE_MISMATCH', `Cần thu đúng số còn lại ${remain.toLocaleString('vi-VN')} đ`, { remainMinor: remain });
      payments.forEach((p, i) => recordPayment(ctx, actor, o, 'balance', p, `${idempotencyKey}:${i}`));
      const day = today(ctx);
      const frameMonths = ctx.db.get<Row>(
        `SELECT MAX(p.warranty_months) AS m FROM glasses_order_items i JOIN product_variants v ON v.id = i.variant_id JOIN products p ON p.id = v.product_id
         WHERE i.order_id = ? AND i.kind = 'frame'`,
        id,
      )?.m;
      const fm = (frameMonths as number | null) ?? setting(ctx, 'frameWarrantyMonths', 12);
      const lm = setting(ctx, 'lensWarrantyMonths', 6);
      const hasFrame = !!ctx.db.get("SELECT 1 FROM glasses_order_items WHERE order_id = ? AND kind = 'frame'", id);
      const hasLens = !!ctx.db.get("SELECT 1 FROM glasses_order_items WHERE order_id = ? AND kind = 'lens'", id);
      ctx.db.run(
        'UPDATE glasses_orders SET delivered_at = ?, delivered_by = ?, frame_warranty_until = ?, lens_warranty_until = ? WHERE id = ?',
        ctx.now(),
        actor.userId,
        hasFrame && fm > 0 ? addMonthsIso(day, fm) : null,
        hasLens && lm > 0 ? addMonthsIso(day, lm) : null,
        id,
      );
      setStatus(ctx, actor, o, 'delivered', 'deliver');
      return { id };
    }),
  );
  return getOrder(ctx, id);
}

/**
 * Hủy đơn (BR-23): đơn đã chốt cần quyền hủy (PIN) + lý do; gọng trả lại kho; tròng có sẵn chỉ hoàn kho khi
 * chưa lắp (đơn đang Chờ tròng / Đang lắp chưa báo lắp xong); phiếu đặt tròng chưa nhận bị hủy; hoàn cọc ≤ số đã thu.
 */
export function cancelOrder(ctx: AppContext, actor: Actor, id: string, input: z.infer<typeof GlassesCancelInput>, idempotencyKey: string, approvalToken?: string | null) {
  ctx.db.tx(() =>
    idem(ctx, idempotencyKey, 'glasses_cancel', () => {
      const o = loadOrder(ctx, id);
      if (o.status === 'delivered' || o.status === 'cancelled') throw conflict('INVALID_STATUS', 'Đơn đã giao hoặc đã hủy, không hủy được');
      let approver: string | null = null;
      if (o.status === 'quote') requirePerm(actor, 'glasses.create');
      else approver = permOrApproval(ctx, actor, 'glasses.cancel', approvalToken, 'Hủy đơn kính đã chốt cần quản lý duyệt');
      if (input.refundMinor > o.paid_minor) throw badRequest('Số tiền hoàn lớn hơn số đã thu');
      const lensRestock = o.status === 'waiting_lens' || (o.status === 'fitting' && !o.fitted_by);
      const items = ctx.db.all<Item>('SELECT * FROM glasses_order_items WHERE order_id = ? AND stock_issued = 1', id);
      for (const it of items) {
        if (it.kind === 'frame' || (it.kind === 'lens' && lensRestock)) {
          issueStock(ctx, o, it, -1);
          ctx.db.run('UPDATE glasses_order_items SET stock_issued = 0 WHERE id = ?', it.id);
        }
      }
      ctx.db.run("UPDATE lens_orders SET status = 'cancelled', cancel_reason = ? WHERE glasses_order_id = ? AND status = 'ordered'", input.reason, id);
      if (input.refundMinor > 0) recordPayment(ctx, actor, o, 'refund', { method: input.refundMethod, amountMinor: input.refundMinor, note: input.reason }, `${idempotencyKey}:refund`, approver);
      ctx.db.run('UPDATE glasses_orders SET cancel_reason = ? WHERE id = ?', input.reason, id);
      setStatus(ctx, actor, o, 'cancelled', 'cancel', input.reason, approver);
      return { id };
    }),
  );
  return getOrder(ctx, id);
}

/**
 * Bảo hành (BR-20): chỉ đơn đã giao; tự xác định còn / hết hạn theo phần (gọng / tròng). Ngoài hạn mà vẫn xử lý
 * miễn phí cần quyền bảo hành (PIN). Phí sửa thu vào ca; chi phí của cửa hàng trừ vào lãi đơn.
 */
export function warrantyClaim(ctx: AppContext, actor: Actor, id: string, input: z.infer<typeof WarrantyClaimInput>, idempotencyKey: string, approvalToken?: string | null) {
  ctx.db.tx(() =>
    idem(ctx, idempotencyKey, 'glasses_warranty', () => {
      const o = loadOrder(ctx, id);
      if (o.status !== 'delivered') throw conflict('INVALID_STATUS', 'Chỉ bảo hành đơn đã giao');
      const until = input.part === 'frame' ? o.frame_warranty_until : o.lens_warranty_until;
      const inW = inWarranty(until, today(ctx));
      let approver: string | null = null;
      if (!inW && input.resolution !== 'refuse' && input.feeMinor === 0) {
        approver = permOrApproval(ctx, actor, 'glasses.warranty', approvalToken, 'Đã hết hạn bảo hành, xử lý miễn phí cần quản lý duyệt');
      } else if (!actor.permissions.has('glasses.warranty') && !actor.permissions.has('glasses.create')) {
        throw forbidden();
      }
      const cid = uuidv7();
      ctx.db.run(
        `INSERT INTO glasses_warranty_claims(id, store_id, claim_no, order_id, part, issue, in_warranty, resolution, fee_minor, cost_minor, created_by, approver_id, created_at, idempotency_key)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        cid,
        ctx.storeId(),
        ctx.nextDocNo('BH'),
        id,
        input.part,
        input.issue,
        inW ? 1 : 0,
        input.resolution,
        input.feeMinor,
        input.costMinor,
        actor.userId,
        approver,
        ctx.now(),
        idempotencyKey,
      );
      if (input.feeMinor > 0) recordPayment(ctx, actor, o, 'fee', { method: input.feeMethod, amountMinor: input.feeMinor, note: input.issue }, `${idempotencyKey}:fee`, approver);
      event(ctx, actor, id, 'warranty', 'delivered', 'delivered', `${input.part}: ${input.issue}`, approver);
      ctx.audit(actor, 'glasses.warranty', 'glasses_order', id, { claimId: cid, inWarranty: inW, ...input }, approver);
      return { id: cid };
    }),
  );
  return getOrder(ctx, id);
}

// ---------------------------------------------------------------- Đọc
export function getOrder(ctx: AppContext, id: string) {
  const o = ctx.db.get<Row>(
    `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, c.code AS customer_code, t.full_name AS technician_name, f.full_name AS fitted_by_name,
       u.full_name AS created_by_name, e.exam_no, e.examiner_name, e.exam_at
     FROM glasses_orders o JOIN customers c ON c.id = o.customer_id JOIN users u ON u.id = o.created_by
     LEFT JOIN users t ON t.id = o.technician_id LEFT JOIN users f ON f.id = o.fitted_by LEFT JOIN eye_exams e ON e.id = o.exam_id
     WHERE o.id = ? AND o.store_id = ?`,
    id,
    ctx.storeId(),
  );
  if (!o) throw notFound('Đơn kính');
  const items = ctx.db.all<Row>(
    `SELECT i.*, s.name AS supplier_name, (SELECT pu.id FROM product_units pu WHERE pu.variant_id = i.variant_id AND pu.is_base = 1) AS product_unit_id
     FROM glasses_order_items i LEFT JOIN suppliers s ON s.id = i.supplier_id WHERE i.order_id = ? ORDER BY i.line_no`,
    id,
  );
  const events = ctx.db.all<Row>(
    `SELECT e.*, u.full_name AS actor_name, a.full_name AS approver_name FROM glasses_order_events e JOIN users u ON u.id = e.actor_id
     LEFT JOIN users a ON a.id = e.approver_id WHERE e.order_id = ? ORDER BY e.created_at, e.rowid`,
    id,
  );
  const payments = ctx.db.all<Row>('SELECT p.*, u.full_name AS created_by_name FROM glasses_payments p JOIN users u ON u.id = p.created_by WHERE p.order_id = ? ORDER BY p.created_at, p.rowid', id);
  const lensOrders = ctx.db.all<Row>('SELECT l.*, s.name AS supplier_name FROM lens_orders l JOIN suppliers s ON s.id = l.supplier_id WHERE l.glasses_order_id = ? ORDER BY l.ordered_at', id);
  const claims = ctx.db.all<Row>('SELECT w.*, u.full_name AS created_by_name FROM glasses_warranty_claims w JOIN users u ON u.id = w.created_by WHERE w.order_id = ? ORDER BY w.created_at', id);
  const fee = payments.filter((p) => p.kind === 'fee').reduce((a, p) => a + p.amount_minor, 0);
  const profit = orderProfit({
    totalMinor: o.status === 'cancelled' ? 0 : o.total_minor,
    itemCostsMinor: items.filter((i) => o.status !== 'cancelled' || i.stock_issued).map((i) => i.cost_minor),
    extraCostMinor: o.extra_cost_minor,
    warrantyCostMinor: claims.reduce((a, c) => a + c.cost_minor, 0),
    feeMinor: fee,
  });
  const rx = (p: 'od' | 'os') => ({ sph: o[`${p}_sph`], cyl: o[`${p}_cyl`], axis: o[`${p}_axis`], add: o[`${p}_add`] }) as EyeRx;
  return {
    id: o.id as string,
    orderNo: o.order_no as string,
    status: o.status as GlassesStatus,
    version: o.version as number,
    customer: { id: o.customer_id as string, name: o.customer_name as string, phone: o.customer_phone as string | null, code: o.customer_code as string },
    exam: o.exam_id ? { id: o.exam_id as string, examNo: o.exam_no as string, examinerName: o.examiner_name as string, examAt: o.exam_at as number } : null,
    od: rx('od'),
    os: rx('os'),
    pdX10: o.pd_x10 as number | null,
    subtotalMinor: o.subtotal_minor as number,
    discountMinor: o.discount_minor as number,
    discountReason: o.discount_reason as string | null,
    totalMinor: o.total_minor as number,
    paidMinor: o.paid_minor as number,
    remainMinor: (o.status === 'cancelled' ? 0 : o.total_minor - o.paid_minor) as number,
    dueAt: o.due_at as number | null,
    technicianId: o.technician_id as string | null,
    technicianName: o.technician_name as string | null,
    fittedByName: o.fitted_by_name as string | null,
    remakeCount: o.remake_count as number,
    extraCostMinor: o.extra_cost_minor as number,
    frameWarrantyUntil: o.frame_warranty_until as string | null,
    lensWarrantyUntil: o.lens_warranty_until as string | null,
    note: o.note as string | null,
    cancelReason: o.cancel_reason as string | null,
    createdBy: o.created_by_name as string,
    createdAt: o.created_at as number,
    confirmedAt: o.confirmed_at as number | null,
    deliveredAt: o.delivered_at as number | null,
    items: items.map((i) => ({
      id: i.id as string,
      lineNo: i.line_no as number,
      kind: i.kind as GlassesItemInput['kind'],
      eye: i.eye as 'od' | 'os' | null,
      source: i.source as GlassesItemInput['source'],
      productUnitId: i.product_unit_id as string | null,
      variantId: i.variant_id as string | null,
      supplierId: i.supplier_id as string | null,
      supplierName: i.supplier_name as string | null,
      description: i.description as string,
      lensIndex: i.lens_index as string | null,
      lensCoating: i.lens_coating as string | null,
      sphCdpt: i.sph_cdpt as number | null,
      cylCdpt: i.cyl_cdpt as number | null,
      qtyMilli: i.qty_milli as number,
      unitPriceMinor: i.unit_price_minor as number,
      lineTotalMinor: i.line_total_minor as number,
      unitCostMinor: i.unit_cost_minor as number,
      costMinor: i.cost_minor as number,
      stockIssued: !!i.stock_issued,
    })),
    events: events.map((e) => ({
      action: e.action as string,
      fromStatus: e.from_status as string | null,
      toStatus: e.to_status as string | null,
      note: e.note as string | null,
      actorName: e.actor_name as string,
      approverName: e.approver_name as string | null,
      at: e.created_at as number,
    })),
    payments: payments.map((p) => ({
      id: p.id as string,
      docNo: p.doc_no as string,
      kind: p.kind as 'deposit' | 'balance' | 'fee' | 'refund',
      method: p.method as 'cash' | 'bank_transfer' | 'card',
      amountMinor: p.amount_minor as number,
      note: p.note as string | null,
      createdBy: p.created_by_name as string,
      at: p.created_at as number,
    })),
    lensOrders: lensOrders.map(lensOrderDto),
    claims: claims.map((c) => ({
      id: c.id as string,
      claimNo: c.claim_no as string,
      part: c.part as 'frame' | 'lens',
      issue: c.issue as string,
      inWarranty: !!c.in_warranty,
      resolution: c.resolution as 'repair' | 'replace' | 'refuse',
      feeMinor: c.fee_minor as number,
      costMinor: c.cost_minor as number,
      createdBy: c.created_by_name as string,
      at: c.created_at as number,
    })),
    profit,
  };
}
export type GlassesOrderDto = ReturnType<typeof getOrder>;

function lensOrderDto(l: Row) {
  return {
    id: l.id as string,
    lensOrderNo: l.lens_order_no as string,
    supplierName: l.supplier_name as string,
    glassesOrderId: l.glasses_order_id as string,
    orderNo: (l.order_no ?? null) as string | null,
    customerName: (l.customer_name ?? null) as string | null,
    reason: l.reason as 'initial' | 'remake' | 'warranty',
    status: l.status as 'ordered' | 'received' | 'cancelled',
    description: l.description as string,
    eye: l.eye as 'od' | 'os' | null,
    sphCdpt: l.sph_cdpt as number | null,
    cylCdpt: l.cyl_cdpt as number | null,
    lensIndex: l.lens_index as string | null,
    lensCoating: l.lens_coating as string | null,
    qtyMilli: l.qty_milli as number,
    costMinor: l.cost_minor as number,
    supplierRef: l.supplier_ref as string | null,
    orderedAt: l.ordered_at as number,
    receivedAt: l.received_at as number | null,
    cancelReason: l.cancel_reason as string | null,
  };
}

export function listOrders(ctx: AppContext, opts: { status?: string; q?: string; customerId?: string; overdue?: boolean; technicianId?: string; from?: number; to?: number }) {
  const where = ['o.store_id = ?'];
  const params: any[] = [ctx.storeId()];
  if (opts.status === 'open') where.push("o.status IN ('waiting_lens','fitting','checking','ready')");
  else if (opts.status) {
    where.push('o.status = ?');
    params.push(opts.status);
  }
  if (opts.customerId) {
    where.push('o.customer_id = ?');
    params.push(opts.customerId);
  }
  if (opts.technicianId) {
    where.push('o.technician_id = ?');
    params.push(opts.technicianId);
  }
  if (opts.overdue) {
    where.push("o.status IN ('waiting_lens','fitting','checking') AND o.due_at IS NOT NULL AND o.due_at < ?");
    params.push(ctx.now());
  }
  if (opts.from !== undefined && opts.to !== undefined) {
    where.push('o.created_at >= ? AND o.created_at < ?');
    params.push(opts.from, opts.to);
  }
  if (opts.q?.trim()) {
    const q = opts.q.trim();
    where.push('(o.order_no LIKE ? OR c.search_text LIKE ? OR c.phone_normalized LIKE ?)');
    params.push(`%${q}%`, `%${normalizeSearch(q)}%`, `%${q.replace(/\D/g, '') || '__none__'}%`);
  }
  return ctx.db
    .all<Row>(
      `SELECT o.id, o.order_no, o.status, o.total_minor, o.paid_minor, o.due_at, o.created_at, o.remake_count, o.delivered_at,
         c.name AS customer_name, c.phone AS customer_phone, t.full_name AS technician_name,
         (SELECT GROUP_CONCAT(description, ' + ') FROM glasses_order_items WHERE order_id = o.id) AS summary
       FROM glasses_orders o JOIN customers c ON c.id = o.customer_id LEFT JOIN users t ON t.id = o.technician_id
       WHERE ${where.join(' AND ')} ORDER BY CASE WHEN o.status IN ('delivered','cancelled') THEN 1 ELSE 0 END, COALESCE(o.due_at, o.created_at), o.created_at DESC LIMIT 1000`,
      ...params,
    )
    .map((r) => ({
      id: r.id as string,
      orderNo: r.order_no as string,
      status: r.status as GlassesStatus,
      totalMinor: r.total_minor as number,
      paidMinor: r.paid_minor as number,
      remainMinor: r.status === 'cancelled' ? 0 : ((r.total_minor - r.paid_minor) as number),
      dueAt: r.due_at as number | null,
      overdue: ['waiting_lens', 'fitting', 'checking'].includes(r.status) && r.due_at !== null && r.due_at < ctx.now(),
      createdAt: r.created_at as number,
      deliveredAt: r.delivered_at as number | null,
      remakeCount: r.remake_count as number,
      customerName: r.customer_name as string,
      customerPhone: r.customer_phone as string | null,
      technicianName: r.technician_name as string | null,
      summary: (r.summary ?? '') as string,
    }));
}

export function listLensOrders(ctx: AppContext, status?: string) {
  const where = ['l.store_id = ?'];
  const params: any[] = [ctx.storeId()];
  if (status) {
    where.push('l.status = ?');
    params.push(status);
  }
  return ctx.db
    .all<Row>(
      `SELECT l.*, s.name AS supplier_name, o.order_no, c.name AS customer_name FROM lens_orders l JOIN suppliers s ON s.id = l.supplier_id
       JOIN glasses_orders o ON o.id = l.glasses_order_id JOIN customers c ON c.id = o.customer_id
       WHERE ${where.join(' AND ')} ORDER BY CASE l.status WHEN 'ordered' THEN 0 ELSE 1 END, l.ordered_at DESC LIMIT 1000`,
      ...params,
    )
    .map(lensOrderDto);
}

/** Bảng gia công: số đơn theo trạng thái + đơn trễ hẹn. */
export function workshopSummary(ctx: AppContext) {
  const rows = ctx.db.all<Row>("SELECT status, COUNT(*) AS n FROM glasses_orders WHERE store_id = ? AND status NOT IN ('delivered','cancelled') GROUP BY status", ctx.storeId());
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.status] = r.n;
  const overdue = ctx.db.get<Row>(
    "SELECT COUNT(*) AS n FROM glasses_orders WHERE store_id = ? AND status IN ('waiting_lens','fitting','checking') AND due_at IS NOT NULL AND due_at < ?",
    ctx.storeId(),
    ctx.now(),
  )!.n as number;
  const lensWaiting = ctx.db.get<Row>("SELECT COUNT(*) AS n FROM lens_orders WHERE store_id = ? AND status = 'ordered'", ctx.storeId())!.n as number;
  return { counts, overdue, lensWaiting };
}

/** Lãi từng đơn đã giao trong kỳ (BR-22). */
export function profitReport(ctx: AppContext, from: number, to: number) {
  const ids = ctx.db.all<Row>("SELECT id FROM glasses_orders WHERE store_id = ? AND status = 'delivered' AND delivered_at >= ? AND delivered_at < ? ORDER BY delivered_at", ctx.storeId(), from, to);
  const rows = ids.map((r) => {
    const o = getOrder(ctx, r.id);
    return {
      id: o.id,
      orderNo: o.orderNo,
      customerName: o.customer.name,
      deliveredAt: o.deliveredAt,
      totalMinor: o.totalMinor,
      revenueMinor: o.profit.revenueMinor,
      costMinor: o.profit.costMinor,
      profitMinor: o.profit.profitMinor,
      remakeCount: o.remakeCount,
    };
  });
  return {
    rows,
    totals: {
      revenueMinor: rows.reduce((a, r) => a + r.revenueMinor, 0),
      costMinor: rows.reduce((a, r) => a + r.costMinor, 0),
      profitMinor: rows.reduce((a, r) => a + r.profitMinor, 0),
      orders: rows.length,
      remakes: rows.reduce((a, r) => a + r.remakeCount, 0),
    },
  };
}

// ======================================================================================== Nhắc khám lại
/**
 * BR-24: khách có lần đo gần nhất (còn hiệu lực) đến hạn khám lại trong `recheckLeadDays` ngày tới hoặc đã quá hạn.
 * Khách đã có lần đo mới hơn thì không nhắc theo lần đo cũ.
 */
export function listRechecks(ctx: AppContext, opts: { includeContacted?: boolean } = {}) {
  const lead = setting(ctx, 'recheckLeadDays', 14);
  const t = today(ctx);
  const limit = addDaysIso(t, lead);
  const rows = ctx.db.all<Row>(
    `SELECT e.id AS exam_id, e.exam_no, e.exam_at, e.recheck_date, c.id AS customer_id, c.name, c.phone, c.code,
       (SELECT r.result FROM recheck_contacts r WHERE r.customer_id = c.id AND r.created_at >= e.created_at ORDER BY r.created_at DESC LIMIT 1) AS last_result,
       (SELECT r.created_at FROM recheck_contacts r WHERE r.customer_id = c.id AND r.created_at >= e.created_at ORDER BY r.created_at DESC LIMIT 1) AS last_contact_at
     FROM eye_exams e JOIN customers c ON c.id = e.customer_id
     WHERE e.store_id = ? AND e.status = 'valid' AND c.active = 1 AND e.recheck_date IS NOT NULL AND e.recheck_date <= ?
       AND NOT EXISTS (SELECT 1 FROM eye_exams n WHERE n.customer_id = e.customer_id AND n.status = 'valid' AND (n.exam_at > e.exam_at OR (n.exam_at = e.exam_at AND n.created_at > e.created_at)))
     ORDER BY e.recheck_date`,
    ctx.storeId(),
    limit,
  );
  return {
    today: t,
    leadDays: lead,
    items: rows
      .filter((r) => opts.includeContacted || (r.last_result !== 'booked' && r.last_result !== 'declined'))
      .map((r) => ({
        customerId: r.customer_id as string,
        customerCode: r.code as string,
        customerName: r.name as string,
        phone: r.phone as string | null,
        examId: r.exam_id as string,
        examNo: r.exam_no as string,
        examAt: r.exam_at as number,
        recheckDate: r.recheck_date as string,
        overdue: (r.recheck_date as string) < t,
        lastResult: r.last_result as string | null,
        lastContactAt: r.last_contact_at as number | null,
      })),
  };
}

function addDaysIso(iso: string, n: number): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) + n);
  return new Date(t).toISOString().slice(0, 10);
}

export function addRecheckContact(ctx: AppContext, actor: Actor, input: z.infer<typeof RecheckContactInput>) {
  requirePerm(actor, 'customers.write');
  return ctx.db.tx(() => {
    getCustomer(ctx, input.customerId);
    const exam = ctx.db.get<Row>("SELECT id FROM eye_exams WHERE customer_id = ? AND status = 'valid' ORDER BY exam_at DESC LIMIT 1", input.customerId);
    const id = uuidv7();
    ctx.db.run(
      'INSERT INTO recheck_contacts(id, store_id, customer_id, exam_id, result, note, created_by, created_at) VALUES (?,?,?,?,?,?,?,?)',
      id,
      ctx.storeId(),
      input.customerId,
      exam?.id ?? null,
      input.result,
      input.note ?? null,
      actor.userId,
      ctx.now(),
    );
    ctx.audit(actor, 'recheck.contact', 'customer', input.customerId, { result: input.result });
    return { id };
  });
}

/** Hồ sơ khách: thông tin, lịch sử đo, đơn kính, lần liên hệ nhắc khám. */
export function customerProfile(ctx: AppContext, customerId: string) {
  const customer = getCustomer(ctx, customerId);
  const contacts = ctx.db
    .all<Row>('SELECT r.*, u.full_name AS by_name FROM recheck_contacts r JOIN users u ON u.id = r.created_by WHERE r.customer_id = ? ORDER BY r.created_at DESC LIMIT 50', customerId)
    .map((r) => ({ result: r.result as string, note: r.note as string | null, by: r.by_name as string, at: r.created_at as number }));
  return { customer, exams: listExams(ctx, customerId), orders: listOrders(ctx, { customerId }), contacts };
}

export function technicians(ctx: AppContext) {
  return ctx.db
    .all<Row>(
      `SELECT u.id, u.full_name FROM users u JOIN role_permissions rp ON rp.role_id = u.role_id
       WHERE u.store_id = ? AND u.active = 1 AND rp.permission_id = 'glasses.workshop' ORDER BY u.full_name`,
      ctx.storeId(),
    )
    .map((r) => ({ id: r.id as string, fullName: r.full_name as string }));
}
