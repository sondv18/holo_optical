// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ liệu mẫu để dùng thử (chọn trong wizard). Toàn bộ hàng mẫu có tiền tố mã "DEMO".
// Tên hàng, thương hiệu, khách, nhà cung cấp đều là tên giả; thông số đo mắt là số liệu minh họa.
import { isoToday } from '@optical/shared';
import type { Row } from '../db/database.ts';
import type { AppContext } from '../core/context.ts';
import { loadActor } from './auth.ts';
import { saveCategory, saveProduct } from './catalog.ts';
import { confirmReceipt, saveReceipt } from './inventory.ts';
import { confirmOrder, createOrder, recordExam } from './optical.ts';
import { saveCustomer, saveSupplier } from './partners.ts';

function addDays(iso: string, n: number): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)) + n);
  return new Date(t).toISOString().slice(0, 10);
}

export function seedSampleData(ctx: AppContext, adminId: string): void {
  const actor = loadActor(ctx, adminId, 'seed')!;
  const unit = (name: string) => ctx.db.get<Row>('SELECT id FROM units WHERE name = ?', name)!.id as string;
  const cat = {
    frame: saveCategory(ctx, actor, null, { name: 'Gọng kính', active: true }),
    lens: saveCategory(ctx, actor, null, { name: 'Tròng kính', active: true }),
    contact: saveCategory(ctx, actor, null, { name: 'Kính áp tròng', active: true }),
    care: saveCategory(ctx, actor, null, { name: 'Nước ngâm & phụ kiện', active: true }),
    sun: saveCategory(ctx, actor, null, { name: 'Kính mát', active: true }),
    service: saveCategory(ctx, actor, null, { name: 'Dịch vụ', active: true }),
  };
  type U = { u: string; f: number; retail: number; bc?: string };
  type Extra = Partial<Parameters<typeof saveProduct>[3]>;
  const P = (sku: string, name: string, categoryId: string, units: U[], x: Extra = {}) =>
    saveProduct(ctx, actor, null, {
      sku,
      name,
      categoryId,
      trackInventory: x.trackInventory ?? true,
      active: true,
      trackLots: x.trackLots ?? false,
      opticalKind: x.opticalKind ?? 'other',
      brand: x.brand ?? null,
      model: x.model ?? null,
      color: x.color ?? null,
      material: x.material ?? null,
      frameSize: x.frameSize ?? null,
      lensIndex: x.lensIndex ?? null,
      lensCoating: x.lensCoating ?? null,
      sphCdpt: x.sphCdpt ?? null,
      cylCdpt: x.cylCdpt ?? null,
      warrantyMonths: x.warrantyMonths ?? null,
      units: units.map((u) => ({
        unitId: unit(u.u),
        factor: u.f,
        isBase: u.f === 1,
        retailPriceMinor: u.retail,
        wholesalePriceMinor: null,
        barcodes: u.bc ? [u.bc] : [],
        active: true,
      })),
    });
  const ids: Record<string, string> = {};
  ids.f1 = P('DEMO-G01', 'Gọng nhựa dẻo MẪU-A 52 đen', cat.frame, [{ u: 'Chiếc', f: 1, retail: 650000 }], {
    opticalKind: 'frame', brand: 'Thương hiệu mẫu A', model: 'A-1201', color: 'Đen', material: 'Nhựa TR90', frameSize: '52-18-140', warrantyMonths: 12,
  });
  ids.f2 = P('DEMO-G02', 'Gọng kim loại MẪU-B 50 vàng', cat.frame, [{ u: 'Chiếc', f: 1, retail: 1200000 }], {
    opticalKind: 'frame', brand: 'Thương hiệu mẫu B', model: 'B-77', color: 'Vàng', material: 'Titan', frameSize: '50-19-145', warrantyMonths: 24,
  });
  ids.f3 = P('DEMO-G03', 'Gọng trẻ em MẪU-C 46 xanh', cat.frame, [{ u: 'Chiếc', f: 1, retail: 450000 }], {
    opticalKind: 'frame', brand: 'Thương hiệu mẫu C', model: 'C-K3', color: 'Xanh', material: 'Nhựa dẻo', frameSize: '46-16-125', warrantyMonths: 6,
  });
  // Tròng có sẵn 1.56 chống ánh sáng xanh, theo độ (mỗi độ một mã hàng)
  const lensPowers: [number, number][] = [
    [-100, 0],
    [-150, 0],
    [-200, 0],
    [-250, 0],
    [-200, -50],
    [-275, -75],
  ];
  for (const [sph, cyl] of lensPowers) {
    const label = `${(sph / 100).toFixed(2)}${cyl ? ' / ' + (cyl / 100).toFixed(2) : ''}`;
    ids[`l${sph}_${cyl}`] = P(`DEMO-T156${sph}${cyl}`, `Tròng 1.56 chống ánh sáng xanh ${label}`, cat.lens, [{ u: 'Chiếc', f: 1, retail: 250000 }], {
      opticalKind: 'lens', brand: 'Tròng mẫu', lensIndex: '1.56', lensCoating: 'Chống ánh sáng xanh', sphCdpt: sph, cylCdpt: cyl, warrantyMonths: 6,
    });
  }
  ids.ct = P('DEMO-AT01', 'Kính áp tròng tháng mẫu -2.00 (hộp 2 miếng)', cat.contact, [{ u: 'Hộp', f: 1, retail: 320000 }], {
    opticalKind: 'contact', brand: 'Áp tròng mẫu', sphCdpt: -200, trackLots: true,
  });
  ids.sol = P('DEMO-NN01', 'Nước ngâm kính áp tròng 360ml', cat.care, [{ u: 'Chai', f: 1, retail: 150000 }], { opticalKind: 'solution', trackLots: true });
  ids.cloth = P('DEMO-PK01', 'Khăn lau kính microfiber', cat.care, [{ u: 'Cái', f: 1, retail: 20000, bc: '2000000000015' }], { opticalKind: 'accessory' });
  ids.sun = P('DEMO-KM01', 'Kính mát phân cực mẫu', cat.sun, [{ u: 'Chiếc', f: 1, retail: 890000 }], { opticalKind: 'sunglasses', warrantyMonths: 12, brand: 'Thương hiệu mẫu A' });
  ids.svc = P('DEMO-DV01', 'Công cắt lắp tròng', cat.service, [{ u: 'Lần', f: 1, retail: 50000 }], { opticalKind: 'service', trackInventory: false });

  const sup = saveSupplier(ctx, actor, null, { name: 'Công ty Tròng kính Mẫu', phone: '0900000000', address: null, note: 'Dữ liệu mẫu, nhận đặt tròng theo độ', active: true });
  const c1 = saveCustomer(ctx, actor, null, { name: 'Chị Lan (mẫu)', phone: '0911111111', groupId: null, creditLimitMinor: null, address: null, taxCode: null, note: null, active: true, birthYear: 1990 });
  const c2 = saveCustomer(ctx, actor, null, { name: 'Anh Minh (mẫu)', phone: '0922222222', groupId: null, creditLimitMinor: null, address: null, taxCode: null, note: null, active: true, birthYear: 1975 });
  const c3 = saveCustomer(ctx, actor, null, { name: 'Bé Na (mẫu)', phone: '0933333333', groupId: null, creditLimitMinor: null, address: null, taxCode: null, note: 'Phụ huynh: chị Hoa', active: true, birthYear: 2016 });

  const baseUnitOf = (productId: string) =>
    ctx.db.get<Row>('SELECT pu.id FROM product_units pu JOIN product_variants v ON v.id = pu.variant_id WHERE v.product_id = ? AND pu.is_base = 1', productId)!.id as string;
  const today = isoToday(ctx.now(), ctx.tz());
  const L = (productId: string, n: number, cost: number, lotNo: string | null = null, days: number | null = null) => ({
    productUnitId: baseUnitOf(productId),
    qtyMilli: n * 1000,
    unitCostMinor: cost,
    lotNo,
    expiryDate: days === null ? null : addDays(today, days),
    mfgDate: days === null ? null : addDays(today, days - 730),
  });
  const rid = saveReceipt(ctx, actor, null, {
    supplierId: sup,
    supplierInvoiceNo: 'DEMO-HD-0001',
    note: 'Tồn đầu kỳ (dữ liệu mẫu)',
    items: [
      L(ids.f1!, 10, 280000),
      L(ids.f2!, 5, 600000),
      L(ids.f3!, 8, 180000),
      ...lensPowers.map(([s, c]) => L(ids[`l${s}_${c}`]!, 6, 90000)),
      L(ids.ct!, 10, 180000, 'AT2501', 60),
      L(ids.ct!, 12, 180000, 'AT2509', 500),
      L(ids.sol!, 15, 80000, 'NN2507', 400),
      L(ids.cloth!, 100, 5000),
      L(ids.sun!, 4, 400000),
    ],
  });
  confirmReceipt(ctx, actor, rid, { docChecked: true });

  // Kết quả đo mẫu (người đo là kỹ thuật viên giả định)
  const now = ctx.now();
  const DAY = 86_400_000;
  const e1 = recordExam(
    ctx,
    actor,
    { customerId: c1, source: 'in_store', examinerName: 'KTV Mẫu', od: { sph: -200, cyl: -50, axis: 180, add: null, va: '10/10' }, os: { sph: -250, cyl: 0, axis: null, add: null, va: '10/10' }, pdX10: 630, note: 'Dữ liệu mẫu' },
    `seed-exam-1-${now}`,
  );
  // Khách 2: đo cách đây gần 1 năm ⇒ xuất hiện trong danh sách nhắc khám lại
  recordExam(
    ctx,
    actor,
    { customerId: c2, examAt: now - 355 * DAY, source: 'external', examinerName: 'Phòng khám mắt mẫu', od: { sph: 150, cyl: 0, axis: null, add: 200, va: '9/10' }, os: { sph: 175, cyl: 0, axis: null, add: 200, va: '9/10' }, pdX10: 645, note: 'Khách mang đơn kính từ nơi khác' },
    `seed-exam-2-${now}`,
  );
  const e3 = recordExam(
    ctx,
    actor,
    { customerId: c3, source: 'in_store', examinerName: 'KTV Mẫu', od: { sph: -150, cyl: 0, axis: null, add: null, va: '8/10' }, os: { sph: -100, cyl: 0, axis: null, add: null, va: '9/10' }, pdX10: 560 },
    `seed-exam-3-${now}`,
  );

  // Đơn 1: gọng + 2 tròng có sẵn, đã chốt (đang lắp)
  const o1 = createOrder(ctx, actor, {
    customerId: c3,
    examId: e3.id,
    items: [
      { kind: 'frame', source: 'stock', productUnitId: baseUnitOf(ids.f3!), qtyMilli: 1000, unitPriceMinor: 450000 },
      { kind: 'lens', eye: 'od', source: 'stock', productUnitId: baseUnitOf(ids['l-150_0']!), qtyMilli: 1000, unitPriceMinor: 250000 },
      { kind: 'lens', eye: 'os', source: 'stock', productUnitId: baseUnitOf(ids['l-100_0']!), qtyMilli: 1000, unitPriceMinor: 250000 },
    ],
    discountMinor: 0,
    dueAt: now + 2 * DAY,
    note: 'Dữ liệu mẫu',
  });
  confirmOrder(ctx, actor, o1.id, { expectedVersion: o1.version, deposit: null }, `seed-confirm-1-${now}`);
  // Đơn 2: gọng có sẵn + tròng đặt NCC (chờ tròng)
  const o2 = createOrder(ctx, actor, {
    customerId: c1,
    examId: e1.id,
    items: [
      { kind: 'frame', source: 'stock', productUnitId: baseUnitOf(ids.f2!), qtyMilli: 1000, unitPriceMinor: 1200000 },
      { kind: 'lens', eye: 'od', source: 'supplier', supplierId: sup, lensIndex: '1.67', lensCoating: 'Chống ánh sáng xanh, siêu mỏng', qtyMilli: 1000, unitPriceMinor: 850000, unitCostMinor: 400000 },
      { kind: 'lens', eye: 'os', source: 'supplier', supplierId: sup, lensIndex: '1.67', lensCoating: 'Chống ánh sáng xanh, siêu mỏng', qtyMilli: 1000, unitPriceMinor: 850000, unitCostMinor: 400000 },
    ],
    discountMinor: 0,
    dueAt: now + 5 * DAY,
    note: 'Dữ liệu mẫu',
  });
  confirmOrder(ctx, actor, o2.id, { expectedVersion: o2.version, deposit: null }, `seed-confirm-2-${now}`);
}
