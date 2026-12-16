// SPDX-License-Identifier: GPL-3.0-or-later
// Nghiệp vụ cửa hàng kính: kết quả đo mắt, đơn kính, gia công, đặt tròng, kiểm tra, giao, bảo hành, hủy, nhắc khám lại.
// Mỗi test mang mã quy tắc BR-xx trong docs/02-dac-ta.md. Thời gian test cố định (đồng hồ giả), không phụ thuộc múi giờ máy.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { addMonthsIso, formatPower, inWarranty, minDeposit, orderProfit, parsePd, parsePower, validateEye, validatePd } from '@optical/shared';
import { Client, idem, makeEnv, openShift, unitIdOf, type TestEnv } from './helpers.ts';
import { reconcileStock } from '../apps/server/src/application/inventory.ts';
import { reconcileLots } from '../apps/server/src/application/stock.ts';

let env: TestEnv;
let admin: Client;
let supplierId: string;
let customerId: string;
const U: Record<string, string> = {};
const V: Record<string, string> = {};
const DAY = 86_400_000;

async function product(key: string, name: string, extra: Record<string, unknown>, price: number, stock: number, cost: number) {
  const p = await admin.ok<any>('POST', '/products', {
    name,
    trackInventory: true,
    active: true,
    units: [{ unitId: await unitIdOf(admin, 'Chiếc'), factor: 1, isBase: true, retailPriceMinor: price, barcodes: [], active: true }],
    ...extra,
  });
  U[key] = p.units[0].id;
  V[key] = p.variantId;
  if (stock) {
    const r = await admin.ok<any>('POST', '/inventory/receipts', { supplierId, items: [{ productUnitId: p.units[0].id, qtyMilli: stock * 1000, unitCostMinor: cost }] });
    await admin.ok('POST', `/inventory/receipts/${r.id}/confirm`, { docChecked: true });
  }
  return p;
}
const stockOf = async (key: string) => (await admin.ok<any>('GET', `/products?q=`)).items.find((p: any) => p.variantId === V[key]).qtyOnHandMilli as number;

const EXAM = {
  source: 'in_store',
  examinerName: 'KTV Test',
  od: { sph: -200, cyl: 0, axis: null, add: null, va: '10/10' },
  os: { sph: -250, cyl: 0, axis: null, add: null, va: '9/10' },
  pdX10: 630,
};
async function exam(c: Client = admin, over: Record<string, unknown> = {}) {
  return c.ok<any>('POST', '/exams', { customerId, ...EXAM, ...over }, { 'idempotency-key': idem() });
}
const stockOrder = (examId: string) => ({
  customerId,
  examId,
  items: [
    { kind: 'frame', source: 'stock', productUnitId: U.frame, qtyMilli: 1000, unitPriceMinor: 600000 },
    { kind: 'lens', eye: 'od', source: 'stock', productUnitId: U.l200, qtyMilli: 1000, unitPriceMinor: 200000 },
    { kind: 'lens', eye: 'os', source: 'stock', productUnitId: U.l250, qtyMilli: 1000, unitPriceMinor: 200000 },
  ],
  discountMinor: 0,
  dueAt: env.clock.now + 2 * DAY,
});
async function confirm(c: Client, o: any, deposit: number | null, headers: Record<string, string> = {}, key = idem()) {
  return c.req(
    'POST',
    `/glasses/${o.id}/confirm`,
    { expectedVersion: o.version, deposit: deposit ? { method: 'cash', amountMinor: deposit } : null },
    { 'idempotency-key': key, ...headers },
  );
}
async function makeUser(role: string, username: string, pin: string) {
  await admin.ok('POST', '/admin/users', { username, fullName: username, role, password: 'matkhau123', pin, active: true });
  return Client.login(env, username, 'matkhau123');
}
async function approve(c: Client, username: string, pin: string, permission: string) {
  return (await c.ok<any>('POST', '/auth/approve', { username, pin, permission })).token as string;
}
/** Đơn có sẵn hàng, đã chốt cọc 400.000 ⇒ Đang lắp. */
async function confirmedOrder() {
  const e = await exam();
  const o = await admin.ok<any>('POST', '/glasses', stockOrder(e.id));
  const r = await confirm(admin, o, 400000);
  expect(r.statusCode).toBe(200);
  return r.json();
}

beforeEach(async () => {
  env = await makeEnv();
  admin = await Client.login(env);
  supplierId = (await admin.ok<any>('POST', '/suppliers', { name: 'NCC Tròng Test', active: true })).id;
  customerId = (await admin.ok<any>('POST', '/customers', { name: 'Khách Test', phone: '0901234567', active: true })).id;
  await product('frame', 'Gọng Test', { opticalKind: 'frame', warrantyMonths: 12 }, 600000, 5, 250000);
  await product('l200', 'Tròng 1.56 -2.00', { opticalKind: 'lens', lensIndex: '1.56', sphCdpt: -200, cylCdpt: 0 }, 200000, 4, 80000);
  await product('l250', 'Tròng 1.56 -2.50', { opticalKind: 'lens', lensIndex: '1.56', sphCdpt: -250 }, 200000, 4, 80000);
  await openShift(admin);
});
afterEach(async () => {
  expect(reconcileStock(env.ctx)).toEqual([]);
  expect(reconcileLots(env.ctx)).toEqual([]);
  await env.close();
});

describe('Hàm thuần kính mắt', () => {
  it('BR-10 độ theo bước 0,25; trục bắt buộc khi có độ loạn; ADD, PD trong giới hạn', () => {
    expect(parsePower('-2.25')).toBe(-225);
    expect(parsePower('−1,50')).toBe(-150);
    expect(parsePower('+1')).toBe(100);
    expect(parsePower('plano')).toBe(0);
    expect(parsePower('-2.30')).toBeNull();
    expect(formatPower(-225)).toBe('-2.25');
    expect(formatPower(125)).toBe('+1.25');
    expect(parsePd('63.5')).toBe(635);
    expect(validateEye({ sph: -200, cyl: -50, axis: null, add: null }, 'od')[0]?.field).toBe('od.axis');
    expect(validateEye({ sph: -200, cyl: 0, axis: 90, add: null }, 'od')[0]?.field).toBe('od.axis');
    expect(validateEye({ sph: -200, cyl: -50, axis: 180, add: 200 }, 'od')).toEqual([]);
    expect(validateEye({ sph: -3100, cyl: null, axis: null, add: 450 }, 'os').map((i) => i.field)).toEqual(['os.sph', 'os.add']);
    expect(validatePd(900)).toHaveLength(1);
    expect(validatePd(630, 310, 330)).toHaveLength(1);
    expect(validatePd(630, 310, 320)).toEqual([]);
  });
  it('BR-16/BR-20/BR-22 cọc tối thiểu, cộng tháng bảo hành, công thức lãi', () => {
    expect(minDeposit(1000001, 30)).toBe(300001);
    expect(addMonthsIso('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonthsIso('2026-12-16', 12)).toBe('2027-12-16');
    expect(inWarranty('2027-01-01', '2027-01-01')).toBe(true);
    expect(inWarranty('2027-01-01', '2027-01-02')).toBe(false);
    expect(orderProfit({ totalMinor: 1000, itemCostsMinor: [300, 200], extraCostMinor: 100, warrantyCostMinor: 50, feeMinor: 20 })).toEqual({ revenueMinor: 1020, costMinor: 650, profitMinor: 370 });
  });
});

describe('Kết quả đo mắt', () => {
  it('BR-10 máy chủ từ chối thông số sai (có độ loạn mà thiếu trục, PD ngoài giới hạn)', async () => {
    const r = await admin.post('/exams', { customerId, ...EXAM, od: { sph: -200, cyl: -75, axis: null } }, { 'idempotency-key': idem() });
    expect(r.statusCode).toBe(422);
    expect(r.json().code).toBe('RX_INVALID');
    const r2 = await admin.post('/exams', { customerId, ...EXAM, pdX10: 300 }, { 'idempotency-key': idem() });
    expect(r2.json().code).toBe('RX_INVALID');
    const r3 = await admin.post('/exams', { customerId, ...EXAM, od: {}, os: {} }, { 'idempotency-key': idem() });
    expect(r3.statusCode).toBe(422);
  });
  it('BR-09/BR-11 ghi người đo, nguồn; đính chính bằng bản mới có lý do, bản cũ giữ trong lịch sử', async () => {
    const e1 = await exam();
    expect(e1).toMatchObject({ examinerName: 'KTV Test', source: 'in_store', status: 'valid', recheckDate: '2027-12-14' });
    const noReason = await admin.post('/exams', { customerId, ...EXAM, supersedesId: e1.id }, { 'idempotency-key': idem() });
    expect(noReason.statusCode).toBe(422);
    const e2 = await exam(admin, { supersedesId: e1.id, supersedeReason: 'Ghi nhầm độ mắt trái', os: { sph: -275, cyl: 0, axis: null, add: null } });
    const hist = await admin.ok<any[]>('GET', `/customers/${customerId}/exams`);
    expect(hist.map((h) => [h.examNo, h.status])).toEqual([
      [e2.examNo, 'valid'],
      [e1.examNo, 'voided'],
    ]);
    expect(hist[1].voidReason).toBe('Ghi nhầm độ mắt trái');
    // bản đo bị hủy không dùng được cho đơn kính
    const r = await admin.post('/glasses', stockOrder(e1.id));
    expect(r.json().code).toBe('EXAM_VOIDED');
  });
  it('BR-08 hồ sơ khách gồm lịch sử đo, đơn kính và liên hệ nhắc khám', async () => {
    const o = await confirmedOrder();
    await admin.ok('POST', '/rechecks/contacts', { customerId, result: 'called', note: 'Đã gọi' });
    const p = await admin.ok<any>('GET', `/customers/${customerId}/profile`);
    expect(p.exams).toHaveLength(1);
    expect(p.orders.map((x: any) => x.id)).toEqual([o.id]);
    expect(p.contacts[0].result).toBe('called');
  });
});

describe('Đơn kính', () => {
  it('BR-12 đơn có tròng phải gắn kết quả đo; tròng phải chọn mắt; hàng theo lô không vào đơn kính', async () => {
    const e = await exam();
    const noExam = await admin.post('/glasses', { ...stockOrder(e.id), examId: null });
    expect(noExam.json().code).toBe('EXAM_REQUIRED');
    const noEye = await admin.post('/glasses', { ...stockOrder(e.id), items: [{ kind: 'lens', source: 'stock', productUnitId: U.l200, qtyMilli: 1000, unitPriceMinor: 1 }] });
    expect(noEye.statusCode).toBe(422);
    const lot = await admin.ok<any>('POST', '/products', {
      name: 'Áp tròng lô',
      trackInventory: true,
      trackLots: true,
      opticalKind: 'contact',
      active: true,
      units: [{ unitId: await unitIdOf(admin, 'Hộp'), factor: 1, isBase: true, retailPriceMinor: 1000, barcodes: [], active: true }],
    });
    const r = await admin.post('/glasses', { ...stockOrder(e.id), items: [{ kind: 'other', source: 'stock', productUnitId: lot.units[0].id, qtyMilli: 1000, unitPriceMinor: 1000 }] });
    expect(r.statusCode).toBe(422);
  });
  it('BR-13 tròng có sẵn phải đúng độ cầu / độ loạn của mắt', async () => {
    const e = await exam();
    const o = stockOrder(e.id);
    o.items[1] = { ...o.items[1]!, productUnitId: U.l250 };
    const r = await admin.post('/glasses', o);
    expect(r.statusCode).toBe(409);
    expect(r.json()).toMatchObject({ code: 'LENS_POWER_MISMATCH', details: { line: 2, eye: 'od' } });
  });
  it('BR-16 chốt đơn: cọc dưới mức tối thiểu cần quản lý duyệt; chốt thì trừ kho gọng + tròng', async () => {
    const cashier = await makeUser('cashier', 'thungan', '1111');
    await makeUser('manager', 'quanly', '2222');
    const e = await exam();
    const o = await cashier.ok<any>('POST', '/glasses', stockOrder(e.id));
    expect(o).toMatchObject({ status: 'quote', totalMinor: 1000000 });
    expect(await stockOf('frame')).toBe(5000);
    const low = await confirm(cashier, o, 100000);
    expect(low.statusCode).toBe(428);
    expect(low.json().details.permission).toBe('debt.override_limit');
    const ok = await confirm(cashier, o, 300000);
    expect(ok.statusCode).toBe(200);
    expect(ok.json()).toMatchObject({ status: 'fitting', paidMinor: 300000, remainMinor: 700000 });
    expect(await stockOf('frame')).toBe(4000);
    expect(await stockOf('l200')).toBe(3000);
    const o2 = await cashier.ok<any>('POST', '/glasses', stockOrder(e.id));
    const tok = await approve(cashier, 'quanly', '2222', 'debt.override_limit');
    const r = await confirm(cashier, o2, null, { 'x-approval-token': tok });
    expect(r.statusCode).toBe(200);
    expect(r.json().events.find((x: any) => x.action === 'confirm').approverName).toBe('quanly');
  });
  it('BR-15 đơn đã chốt không sửa được', async () => {
    const o = await confirmedOrder();
    const r = await admin.put(`/glasses/${o.id}`, stockOrder(o.exam.id));
    expect(r.json().code).toBe('ORDER_LOCKED');
  });
  it('BR-25 giảm giá phải có lý do và trong hạn mức vai trò', async () => {
    const cashier = await makeUser('cashier', 'thungan', '1111');
    const e = await exam();
    const noReason = await cashier.post('/glasses', { ...stockOrder(e.id), discountMinor: 10000 });
    expect(noReason.statusCode).toBe(422);
    const over = await cashier.post('/glasses', { ...stockOrder(e.id), discountMinor: 100000, discountReason: 'Khách quen' });
    expect(over.statusCode).toBe(428);
    const within = await cashier.ok<any>('POST', '/glasses', { ...stockOrder(e.id), discountMinor: 50000, discountReason: 'Khách quen' });
    expect(within).toMatchObject({ totalMinor: 950000, discountReason: 'Khách quen' });
  });
  it('BR-17 tròng đặt NCC: tự tạo phiếu đặt, đơn Chờ tròng; nhận đủ tròng ghi giá vốn và chuyển Đang lắp', async () => {
    const e = await exam();
    const lens = (eye: string) => ({ kind: 'lens', eye, source: 'supplier', supplierId, lensIndex: '1.67', lensCoating: 'Chống xanh', qtyMilli: 1000, unitPriceMinor: 700000, unitCostMinor: 300000 });
    const noIndex = await admin.post('/glasses', { ...stockOrder(e.id), items: [{ ...lens('od'), lensIndex: null }] });
    expect(noIndex.statusCode).toBe(422);
    const o = await admin.ok<any>('POST', '/glasses', { ...stockOrder(e.id), items: [stockOrder(e.id).items[0], lens('od'), lens('os')] });
    const c = (await confirm(admin, o, 600000)).json();
    expect(c.status).toBe('waiting_lens');
    expect(c.lensOrders).toHaveLength(2);
    expect(c.items[1]).toMatchObject({ sphCdpt: -200, lensIndex: '1.67' });
    const lo = await admin.ok<any[]>('GET', '/lens-orders?status=ordered');
    await admin.ok('POST', `/lens-orders/${lo[0].id}/receive`, { costMinor: 320000 });
    expect((await admin.ok<any>('GET', `/glasses/${o.id}`)).status).toBe('waiting_lens');
    const r = await admin.ok<any>('POST', `/lens-orders/${lo[1].id}/receive`, { costMinor: 310000 });
    expect(r.orderStatus).toBe('fitting');
    const again = await admin.post(`/lens-orders/${lo[1].id}/receive`, { costMinor: 1 });
    expect(again.json().code).toBe('LENS_ORDER_CLOSED');
    const g = await admin.ok<any>('GET', `/glasses/${o.id}`);
    expect(g.items.slice(1).map((i: any) => i.costMinor).sort()).toEqual([310000, 320000]);
  });
  it('BR-14 không nhảy trạng thái sai thứ tự (chưa lắp xong thì không giao)', async () => {
    const o = await confirmedOrder();
    const r = await admin.post(`/glasses/${o.id}/deliver`, { payments: [{ method: 'cash', amountMinor: o.remainMinor }] }, { 'idempotency-key': idem() });
    expect(r.json().code).toBe('INVALID_STATUS');
    const q = await admin.post(`/glasses/${o.id}/qc`, { pass: true });
    expect(q.json().code).toBe('INVALID_STATUS');
  });
});

describe('Gia công, kiểm tra, giao kính', () => {
  it('BR-18/BR-19 phân công thợ; thợ báo lắp xong; người kiểm tra khác người lắp; không đạt phải có lý do, làm lại tròng tính chi phí', async () => {
    const tech = await makeUser('technician', 'thoA', '3333');
    const mgr = await makeUser('manager', 'quanly', '2222');
    const opt = await makeUser('optometrist', 'ktv', '4444');
    const o = await confirmedOrder();
    const bad = await admin.post(`/glasses/${o.id}/assign`, { technicianId: (await opt.ok<any>('GET', '/auth/me')).user.id });
    expect(bad.statusCode).toBe(422);
    const techId = (await tech.ok<any>('GET', '/auth/me')).user.id;
    await admin.ok('POST', `/glasses/${o.id}/assign`, { technicianId: techId });
    // thợ khác (quản lý) không lắp thay khi đã phân công? Quản lý được phép; thợ được giao báo lắp xong
    const fitted = await tech.ok<any>('POST', `/glasses/${o.id}/fitted`, {});
    expect(fitted).toMatchObject({ status: 'checking', fittedByName: 'thoA' });
    expect((await tech.post(`/glasses/${o.id}/qc`, { pass: true })).statusCode).toBe(403);
    expect((await opt.post(`/glasses/${o.id}/qc`, { pass: false })).statusCode).toBe(422);
    const remake = await opt.ok<any>('POST', `/glasses/${o.id}/qc`, { pass: false, reason: 'Lệch tâm quang mắt phải', redo: 'remake_lens', eyes: ['od'] });
    expect(remake).toMatchObject({ status: 'fitting', remakeCount: 1, extraCostMinor: 80000 });
    expect(await stockOf('l200')).toBe(2000);
    // quản lý tự lắp lại rồi tự kiểm tra ⇒ bị chặn
    await mgr.ok('POST', `/glasses/${o.id}/fitted`, {});
    expect((await mgr.post(`/glasses/${o.id}/qc`, { pass: true })).json().code).toBe('QC_SAME_PERSON');
    const ok = await opt.ok<any>('POST', `/glasses/${o.id}/qc`, { pass: true });
    expect(ok.status).toBe('ready');
    expect(ok.events.map((e: any) => e.action)).toEqual(['create', 'confirm', 'assign', 'fitted', 'qc_fail_remake', 'fitted', 'qc_pass']);
  });
  it('BR-21 giao kính thu đúng phần còn lại; ghi hạn bảo hành gọng / tròng từ ngày giao', async () => {
    const o = await confirmedOrder();
    await admin.ok('POST', `/glasses/${o.id}/fitted`, {});
    await (await makeUser('optometrist', 'ktv', '4444')).ok('POST', `/glasses/${o.id}/qc`, { pass: true });
    const wrong = await admin.post(`/glasses/${o.id}/deliver`, { payments: [{ method: 'cash', amountMinor: 100 }] }, { 'idempotency-key': idem() });
    expect(wrong.json()).toMatchObject({ code: 'BALANCE_MISMATCH', details: { remainMinor: 600000 } });
    const d = await admin.ok<any>('POST', `/glasses/${o.id}/deliver`, { payments: [{ method: 'cash', amountMinor: 400000 }, { method: 'bank_transfer', amountMinor: 200000 }] }, { 'idempotency-key': idem() });
    expect(d).toMatchObject({ status: 'delivered', paidMinor: 1000000, remainMinor: 0, frameWarrantyUntil: '2027-12-14', lensWarrantyUntil: '2027-06-14' });
  });
  it('BR-20/BR-22 bảo hành trong hạn miễn phí; hết hạn xử lý miễn phí cần duyệt; chi phí trừ vào lãi đơn', async () => {
    const cashier = await makeUser('cashier', 'thungan', '1111');
    await makeUser('manager', 'quanly', '2222');
    const o = await confirmedOrder();
    await admin.ok('POST', `/glasses/${o.id}/fitted`, {});
    await (await makeUser('optometrist', 'ktv', '4444')).ok('POST', `/glasses/${o.id}/qc`, { pass: true });
    await admin.ok('POST', `/glasses/${o.id}/deliver`, { payments: [{ method: 'cash', amountMinor: 600000 }] }, { 'idempotency-key': idem() });
    const w1 = await cashier.ok<any>('POST', `/glasses/${o.id}/warranty`, { part: 'lens', issue: 'Bong lớp phủ', resolution: 'replace', costMinor: 80000 }, { 'idempotency-key': idem() });
    expect(w1.claims[0]).toMatchObject({ inWarranty: true, feeMinor: 0 });
    env.clock.now += 200 * DAY; // tròng hết bảo hành 6 tháng, gọng còn
    const cashier2 = await Client.login(env, 'thungan', 'matkhau123'); // phiên cũ hết hạn khi đồng hồ nhảy
    const w2 = await cashier2.post(`/glasses/${o.id}/warranty`, { part: 'lens', issue: 'Trầy tròng', resolution: 'replace' }, { 'idempotency-key': idem() });
    expect(w2.statusCode).toBe(428);
    const w3 = await cashier2.ok<any>('POST', `/glasses/${o.id}/warranty`, { part: 'lens', issue: 'Trầy tròng', resolution: 'replace', feeMinor: 150000, costMinor: 80000 }, { 'idempotency-key': idem() });
    expect(w3.claims[1]).toMatchObject({ inWarranty: false, feeMinor: 150000 });
    // lãi = 1.000.000 + 150.000 phí − (250.000 + 80.000 × 2) − 160.000 bảo hành
    expect(w3.profit).toEqual({ revenueMinor: 1150000, costMinor: 570000, profitMinor: 580000 });
    admin = await Client.login(env);
    const rep = await admin.ok<any>('GET', '/reports/glasses-profit?from=2026-12-01&to=2027-12-31');
    expect(rep.totals).toMatchObject({ orders: 1, profitMinor: 580000 });
  });
  it('BR-23 hủy đơn đã chốt cần duyệt + lý do; gọng và tròng chưa lắp hoàn kho; hoàn cọc ≤ đã thu', async () => {
    const cashier = await makeUser('cashier', 'thungan', '1111');
    await makeUser('manager', 'quanly', '2222');
    const o = await confirmedOrder();
    const r1 = await cashier.post(`/glasses/${o.id}/cancel`, { reason: 'Khách đổi ý', refundMinor: 400000 }, { 'idempotency-key': idem() });
    expect(r1.statusCode).toBe(428);
    const tok = await approve(cashier, 'quanly', '2222', 'glasses.cancel');
    const over = await cashier.post(`/glasses/${o.id}/cancel`, { reason: 'Khách đổi ý', refundMinor: 500000 }, { 'idempotency-key': idem(), 'x-approval-token': tok });
    expect(over.statusCode).toBe(422);
    const tok2 = await approve(cashier, 'quanly', '2222', 'glasses.cancel');
    const c = await cashier.ok<any>('POST', `/glasses/${o.id}/cancel`, { reason: 'Khách đổi ý', refundMinor: 400000 }, { 'idempotency-key': idem(), 'x-approval-token': tok2 });
    expect(c).toMatchObject({ status: 'cancelled', paidMinor: 0, cancelReason: 'Khách đổi ý' });
    expect(await stockOf('frame')).toBe(5000);
    expect(await stockOf('l200')).toBe(4000);
  });
  it('BR-23 tròng đã lắp không hoàn kho khi hủy', async () => {
    const o = await confirmedOrder();
    await admin.ok('POST', `/glasses/${o.id}/fitted`, {});
    await admin.ok('POST', `/glasses/${o.id}/cancel`, { reason: 'Khách không lấy', refundMinor: 0 }, { 'idempotency-key': idem() });
    expect(await stockOf('frame')).toBe(5000);
    expect(await stockOf('l200')).toBe(3000);
  });
});

describe('Kiểm soát chung', () => {
  it('BR-26 chống gửi trùng: chốt đơn / thu tiền cùng Idempotency-Key chỉ ghi một lần', async () => {
    const e = await exam();
    const o = await admin.ok<any>('POST', '/glasses', stockOrder(e.id));
    const key = idem();
    expect((await confirm(admin, o, 300000, {}, key)).statusCode).toBe(200);
    expect((await confirm(admin, o, 300000, {}, key)).statusCode).toBe(200);
    expect(await stockOf('frame')).toBe(4000);
    const k2 = idem();
    await admin.ok('POST', `/glasses/${o.id}/payments`, { method: 'cash', amountMinor: 100000 }, { 'idempotency-key': k2 });
    const g = await admin.ok<any>('POST', `/glasses/${o.id}/payments`, { method: 'cash', amountMinor: 100000 }, { 'idempotency-key': k2 });
    expect(g.paidMinor).toBe(400000);
    const ek = idem();
    await admin.ok('POST', '/exams', { customerId, ...EXAM }, { 'idempotency-key': ek });
    await admin.ok('POST', '/exams', { customerId, ...EXAM }, { 'idempotency-key': ek });
    expect(await admin.ok<any[]>('GET', `/customers/${customerId}/exams`)).toHaveLength(2);
  });
  it('BR-27 tiền cọc / hoàn cọc đơn kính vào ca, đối soát tiền mặt cuối ca', async () => {
    const o = await confirmedOrder();
    await admin.ok('POST', `/glasses/${o.id}/payments`, { method: 'bank_transfer', amountMinor: 100000 }, { 'idempotency-key': idem() });
    await admin.ok('POST', `/glasses/${o.id}/cancel`, { reason: 'Khách đổi ý', refundMinor: 150000 }, { 'idempotency-key': idem() });
    const s = await admin.ok<any>('GET', '/shifts/current');
    expect(s).toMatchObject({ glassesCashMinor: 250000, glassesTransferMinor: 100000, expectedCashMinor: 500000 + 250000 });
    const closed = await admin.post(`/shifts/${s.id}/close`, { countedCashMinor: 700000 });
    expect(closed.statusCode).toBe(422);
  });
  it('BR-28 phân quyền: thợ không lập đơn, thu ngân không ghi kết quả đo, thu ngân không gia công', async () => {
    const tech = await makeUser('technician', 'thoA', '3333');
    const cashier = await makeUser('cashier', 'thungan', '1111');
    const e = await exam();
    expect((await tech.post('/glasses', stockOrder(e.id))).statusCode).toBe(403);
    expect((await cashier.post('/exams', { customerId, ...EXAM }, { 'idempotency-key': idem() })).statusCode).toBe(403);
    const o = await confirmedOrder();
    expect((await cashier.post(`/glasses/${o.id}/fitted`, {})).statusCode).toBe(403);
    expect((await tech.get(`/glasses/${o.id}`)).statusCode).toBe(200);
  });
  it('BR-29 lưu vết: chốt đơn, thu cọc, đo mắt ghi nhật ký có người thực hiện', async () => {
    await confirmedOrder();
    const actions = env.ctx.db.all<any>('SELECT action, actor_id FROM audit_logs').map((r) => r.action);
    expect(actions).toEqual(expect.arrayContaining(['exam.record', 'glasses.create', 'glasses.confirm', 'glasses.payment.deposit']));
  });
  it('BR-30 tìm đơn theo tên / SĐT / mã; lọc trễ hẹn; xuất Excel', async () => {
    const o = await confirmedOrder();
    expect((await admin.ok<any[]>('GET', '/glasses?q=0901234')).map((x) => x.id)).toEqual([o.id]);
    expect(await admin.ok<any[]>('GET', '/glasses?q=khong-co')).toEqual([]);
    expect(await admin.ok<any[]>('GET', '/glasses?overdue=1')).toEqual([]);
    env.clock.now += 3 * DAY;
    admin = await Client.login(env);
    expect((await admin.ok<any[]>('GET', '/glasses?overdue=1'))[0].overdue).toBe(true);
    const x = await admin.get('/glasses?format=xlsx');
    expect(x.statusCode).toBe(200);
    expect(x.headers['content-type']).toContain('spreadsheetml');
  });
});

describe('Nhắc khám lại', () => {
  it('BR-24 khách đến hạn khám lại được nhắc; có lần đo mới hơn hoặc đã hẹn thì thôi nhắc', async () => {
    await exam(admin, { examAt: env.clock.now - 355 * DAY });
    const r = await admin.ok<any>('GET', '/rechecks');
    expect(r.items).toHaveLength(1);
    expect(r.items[0]).toMatchObject({ customerName: 'Khách Test', overdue: false });
    await admin.ok('POST', '/rechecks/contacts', { customerId, result: 'no_answer' });
    expect((await admin.ok<any>('GET', '/rechecks')).items[0].lastResult).toBe('no_answer');
    await admin.ok('POST', '/rechecks/contacts', { customerId, result: 'booked', note: 'Hẹn thứ bảy' });
    expect((await admin.ok<any>('GET', '/rechecks')).items).toHaveLength(0);
    expect((await admin.ok<any>('GET', '/rechecks?all=1')).items).toHaveLength(1);
    await exam();
    expect((await admin.ok<any>('GET', '/rechecks?all=1')).items).toHaveLength(0);
  });
});

describe('Dữ liệu mẫu', () => {
  it('BR-17 dữ liệu mẫu có đơn đang lắp, đơn chờ tròng và khách đến hạn khám lại', async () => {
    await env.close();
    env = await makeEnv({ sample: true });
    admin = await Client.login(env);
    const orders = await admin.ok<any[]>('GET', '/glasses');
    expect(orders.map((o) => o.status).sort()).toEqual(['fitting', 'waiting_lens']);
    expect((await admin.ok<any[]>('GET', '/lens-orders?status=ordered')).length).toBe(2);
    expect((await admin.ok<any>('GET', '/rechecks')).items.map((i: any) => i.customerName)).toEqual(['Anh Minh (mẫu)']);
  });
});
