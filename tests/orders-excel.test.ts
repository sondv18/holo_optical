// SPDX-License-Identifier: GPL-3.0-or-later
// Excel đơn hàng hằng ngày: tùy chọn trong Sao lưu, mặc định bật, giữ 5 bản gần nhất.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Client, createProduct, idem, makeEnv, openShift, receive, unitIdOf, type TestEnv } from './helpers.ts';
import { exportOrdersExcel, ordersExcelDir, runDailyOrdersExcel } from '../apps/server/src/application/ordersExcel.ts';

let env: TestEnv;
let admin: Client;
const DAY = 86400_000;
// exceljs là phụ thuộc của apps/server, nạp từ đó để đọc lại file đã xuất.
const ExcelJS = createRequire(new URL('../apps/server/package.json', import.meta.url))('exceljs') as typeof import('exceljs');

beforeEach(async () => {
  env = await makeEnv();
  admin = await Client.login(env);
});
afterEach(async () => {
  await env.close();
});

async function sellThree() {
  const p = await createProduct(admin, 'Nước ngọt Cola', [{ unit: 'Lon', factor: 1, retail: 10000, wholesale: 9000, barcode: '8930000000011' }]);
  await receive(admin, p.unitIdByFactor(1), 10000, 7000);
  await openShift(admin);
  const d = await admin.ok<any>('POST', '/sales/drafts', {});
  await admin.ok('POST', `/sales/drafts/${d.id}/items`, { barcode: '8930000000011', qtyMilli: 3000 });
  const fresh = await admin.ok<any>('GET', `/sales/drafts/${d.id}`);
  const r = await admin.req(
    'POST',
    `/sales/drafts/${d.id}/checkout`,
    { expectedVersion: fresh.version, payments: [{ method: 'cash', amountMinor: 30000, tenderedMinor: 30000 }], debtMinor: 0 },
    { 'idempotency-key': idem() },
  );
  expect(r.statusCode).toBe(201);
  return r.json();
}

describe('Excel đơn hàng hằng ngày', () => {
  it('mặc định bật; hôm nay chưa xuất, qua ngày thì xuất đúng 1 file có đơn và dòng hàng; chạy lại không xuất trùng', async () => {
    const settings = await admin.ok<any>('GET', '/settings');
    expect(settings.backupOrdersExcel).toBe(true);
    await sellThree();
    expect(await runDailyOrdersExcel(env.ctx)).toEqual([]); // ngày đang bán chưa xuất
    env.clock.now += DAY;
    expect(await runDailyOrdersExcel(env.ctx)).toEqual(['DonHang_2026-12-14.xlsx']);
    expect(await runDailyOrdersExcel(env.ctx)).toEqual([]);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path.join(ordersExcelDir(env.ctx), 'DonHang_2026-12-14.xlsx'));
    const orders = wb.getWorksheet('Đơn bán lẻ')!;
    expect(orders.rowCount).toBe(2);
    expect(orders.getRow(2).getCell(8).value).toBe(30000); // Tổng tiền
    expect(orders.getRow(2).getCell(11).value).toBe('Tiền mặt');
    const items = wb.getWorksheet('Chi tiết hàng')!;
    expect(items.rowCount).toBe(2);
    expect(items.getRow(2).getCell(3).value).toBe('Nước ngọt Cola');
    expect(items.getRow(2).getCell(5).value).toBe(3);
    expect(wb.getWorksheet('Đơn kính')!.rowCount).toBe(1); // chỉ tiêu đề
  });

  it('đơn kính chốt cọc trong ngày: trang Đơn kính (độ mắt), Chi tiết đơn kính, Tiền thu đơn kính', async () => {
    const frame = await admin.ok<any>('POST', '/products', {
      name: 'Gọng Test',
      opticalKind: 'frame',
      trackInventory: true,
      active: true,
      units: [{ unitId: await unitIdOf(admin, 'Chiếc'), factor: 1, isBase: true, retailPriceMinor: 600000, barcodes: [], active: true }],
    });
    await receive(admin, frame.units[0].id, 3000, 250000);
    const customerId = (await admin.ok<any>('POST', '/customers', { name: 'Khách Kính', phone: '0901234567', active: true })).id;
    const exam = await admin.ok<any>(
      'POST',
      '/exams',
      { customerId, source: 'in_store', examinerName: 'KTV Test', od: { sph: -200, cyl: -50, axis: 180, add: null, va: '10/10' }, os: { sph: -250, cyl: 0, axis: null, add: null, va: '9/10' }, pdX10: 630 },
      { 'idempotency-key': idem() },
    );
    await openShift(admin);
    const o = await admin.ok<any>('POST', '/glasses', {
      customerId,
      examId: exam.id,
      items: [
        { kind: 'frame', source: 'stock', productUnitId: frame.units[0].id, qtyMilli: 1000, unitPriceMinor: 600000 },
        { kind: 'service', source: 'none', description: 'Cắt lắp tròng', qtyMilli: 1000, unitPriceMinor: 50000 },
      ],
      discountMinor: 0,
      dueAt: env.clock.now + 2 * DAY,
    });
    const r = await admin.req('POST', `/glasses/${o.id}/confirm`, { expectedVersion: o.version, deposit: { method: 'cash', amountMinor: 400000 } }, { 'idempotency-key': idem() });
    expect(r.statusCode).toBe(200);
    env.clock.now += DAY;
    expect(await runDailyOrdersExcel(env.ctx)).toEqual(['DonHang_2026-12-14.xlsx']);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.readFile(path.join(ordersExcelDir(env.ctx), 'DonHang_2026-12-14.xlsx'));
    const g = wb.getWorksheet('Đơn kính')!;
    expect(g.rowCount).toBe(2);
    expect(g.getRow(2).getCell(4).value).toBe('Khách Kính');
    expect(g.getRow(2).getCell(6).value).toBe('-2.00 / -0.50 / 180');
    expect(g.getRow(2).getCell(8).value).toBe(63);
    expect(g.getRow(2).getCell(11).value).toBe(650000);
    expect(g.getRow(2).getCell(12).value).toBe(400000);
    expect(g.getRow(2).getCell(13).value).toBe(250000);
    const d = wb.getWorksheet('Chi tiết đơn kính')!;
    expect(d.rowCount).toBe(3);
    expect(d.getRow(2).getCell(2).value).toBe('Gọng');
    expect(d.getRow(3).getCell(4).value).toBe('Cắt lắp tròng');
    const pay = wb.getWorksheet('Tiền thu đơn kính')!;
    expect(pay.rowCount).toBe(2);
    expect(pay.getRow(2).getCell(5).value).toBe('Cọc');
    expect(pay.getRow(2).getCell(7).value).toBe(400000);
    expect(wb.getWorksheet('Đơn bán lẻ')!.rowCount).toBe(1);
  });

  it('API liệt kê và tải về; thu ngân không có quyền; tên file lạ bị chặn', async () => {
    await sellThree();
    env.clock.now += DAY;
    await runDailyOrdersExcel(env.ctx);
    admin = await Client.login(env); // phiên cũ hết hạn sau khi đồng hồ qua ngày
    const list = await admin.ok<any>('GET', '/admin/orders-excel');
    expect(list.enabled).toBe(true);
    expect(list.keep).toBe(5);
    expect(list.items.map((f: any) => f.name)).toEqual(['DonHang_2026-12-14.xlsx']);
    const dl = await admin.get('/admin/orders-excel/DonHang_2026-12-14.xlsx/download');
    expect(dl.statusCode).toBe(200);
    expect(dl.headers['content-type']).toContain('spreadsheetml');
    expect((await admin.get('/admin/orders-excel/..%2Fpos.db/download')).statusCode).toBe(422);
    await admin.ok('POST', '/admin/users', { username: 'thungan', fullName: 'Thu Ngân', role: 'cashier', password: 'cashier123', pin: '5555', active: true });
    const cashier = await Client.login(env, 'thungan', 'cashier123');
    expect((await cashier.get('/admin/orders-excel')).statusCode).toBe(403);
  });

  it('giữ 5 bản gần nhất, cả ở thư mục sao lưu ngoài', async () => {
    const ext = path.join(env.dir, 'usb');
    env.ctx.setSetting('backupExternalDir', ext);
    await sellThree();
    const dir = ordersExcelDir(env.ctx);
    fs.mkdirSync(path.join(ext, 'excel'), { recursive: true });
    for (let d = 1; d <= 6; d++) {
      const n = `DonHang_2026-12-0${d}.xlsx`;
      fs.writeFileSync(path.join(dir, n), 'x');
      fs.writeFileSync(path.join(ext, 'excel', n), 'x');
    }
    fs.writeFileSync(path.join(dir, 'ghi-chu.txt'), 'không phải file Excel đơn, không được xóa');
    expect(await exportOrdersExcel(env.ctx, '20261214')).toBe('DonHang_2026-12-14.xlsx');
    const kept = fs.readdirSync(dir).filter((f) => f.startsWith('DonHang_')).sort();
    expect(kept).toEqual(['DonHang_2026-12-03.xlsx', 'DonHang_2026-12-04.xlsx', 'DonHang_2026-12-05.xlsx', 'DonHang_2026-12-06.xlsx', 'DonHang_2026-12-14.xlsx']);
    expect(fs.readdirSync(path.join(ext, 'excel')).sort()).toEqual(kept);
    expect(fs.existsSync(path.join(dir, 'ghi-chu.txt'))).toBe(true);
  });

  it('ngày không có đơn không tạo file; tắt tùy chọn thì không xuất', async () => {
    expect(await exportOrdersExcel(env.ctx, '20261214')).toBeNull();
    const s = await admin.ok<any>('GET', '/settings');
    await admin.ok('PUT', '/settings', { ...s, backupOrdersExcel: false, timezone: undefined });
    expect((await admin.ok<any>('GET', '/settings')).backupOrdersExcel).toBe(false);
    await sellThree();
    env.clock.now += DAY;
    expect(await runDailyOrdersExcel(env.ctx)).toEqual([]);
    expect(fs.readdirSync(ordersExcelDir(env.ctx))).toEqual([]);
  });
});
