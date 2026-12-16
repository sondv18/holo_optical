// SPDX-License-Identifier: GPL-3.0-or-later
// API kính mắt: kết quả đo, hồ sơ khách, đơn kính, gia công, đặt tròng NCC, bảo hành, nhắc khám lại.
import type { FastifyInstance, FastifyRequest } from 'fastify';
import {
  ExamInput,
  ExamVoidInput,
  formatPd,
  formatPower,
  GLASSES_STATUS_LABEL,
  GlassesAssignInput,
  GlassesCancelInput,
  GlassesConfirmInput,
  GlassesDeliverInput,
  GlassesOrderInput,
  GlassesPayInput,
  GlassesQcInput,
  LensReceiveInput,
  RecheckContactInput,
  translate,
  WarrantyClaimInput,
  type Lang,
  type Permission,
} from '@optical/shared';
import type { Actor, AppContext } from '../core/context.ts';
import { forbidden } from '../core/errors.ts';
import * as optical from '../application/optical.ts';
import type * as reports from '../application/reports.ts';
import { reqLang } from './app.ts';

export interface RouteHelpers {
  base: string;
  A: (req: FastifyRequest) => Actor;
  need: (req: FastifyRequest, p: Permission) => void;
  q: (req: FastifyRequest) => Record<string, string | undefined>;
  p: (req: FastifyRequest) => Record<string, string>;
  approval: (req: FastifyRequest) => string | null;
  range: (req: FastifyRequest) => { from: number; to: number };
  exportSheet: (reply: any, sheet: reports.Sheet, format: string, name: string, lang: Lang) => Promise<unknown>;
}

export function registerOpticalRoutes(app: FastifyInstance, ctx: AppContext, h: RouteHelpers): void {
  const { base, A, need, q, p, approval, range, exportSheet } = h;
  const key = (req: FastifyRequest) => String(req.headers['idempotency-key'] ?? '');

  // ---------- Kết quả đo
  app.get(`${base}/customers/:id/profile`, async (req) => {
    need(req, 'customers.read');
    return optical.customerProfile(ctx, p(req).id!);
  });
  app.get(`${base}/customers/:id/exams`, async (req) => {
    need(req, 'exams.read');
    return optical.listExams(ctx, p(req).id!);
  });
  app.post(`${base}/exams`, async (req) => optical.recordExam(ctx, A(req), ExamInput.parse(req.body), key(req)));
  app.get(`${base}/exams/:id`, async (req) => {
    need(req, 'exams.read');
    return optical.getExam(ctx, p(req).id!);
  });
  app.post(`${base}/exams/:id/void`, async (req) => optical.voidExam(ctx, A(req), p(req).id!, ExamVoidInput.parse(req.body).reason));

  // ---------- Đơn kính
  const canSeeOrders = (req: FastifyRequest) => {
    const a = A(req);
    if (!['glasses.create', 'glasses.workshop', 'glasses.qc'].some((x) => a.permissions.has(x as Permission))) throw forbidden();
  };
  app.get(`${base}/glasses`, async (req, reply) => {
    canSeeOrders(req);
    const x = q(req);
    const r = x.from ? range(req) : null;
    const rows = optical.listOrders(ctx, {
      status: x.status,
      q: x.q,
      customerId: x.customerId,
      overdue: x.overdue === '1',
      technicianId: x.mine === '1' ? A(req).userId : x.technicianId,
      ...(r ?? {}),
    });
    if (x.format) {
      const lang = reqLang(req);
      const sheet: reports.Sheet = {
        title: 'Don kinh',
        columns: [
          { key: 'orderNo', header: 'Mã đơn' },
          { key: 'createdAt', header: 'Ngày lập', type: 'datetime' },
          { key: 'customerName', header: 'Khách hàng' },
          { key: 'customerPhone', header: 'Điện thoại' },
          { key: 'summary', header: 'Gọng + tròng' },
          { key: 'statusLabel', header: 'Trạng thái' },
          { key: 'dueAt', header: 'Hẹn lấy', type: 'datetime' },
          { key: 'technicianName', header: 'Thợ lắp' },
          { key: 'totalMinor', header: 'Tổng tiền', type: 'money' },
          { key: 'paidMinor', header: 'Đã thu', type: 'money' },
          { key: 'remainMinor', header: 'Còn lại', type: 'money' },
        ],
        rows: rows.map((r) => ({ ...r, statusLabel: translate(lang, GLASSES_STATUS_LABEL[r.status]) })),
      };
      return exportSheet(reply, sheet, x.format, translate(lang, 'don-kinh'), lang);
    }
    return rows;
  });
  app.get(`${base}/glasses/summary`, async (req) => {
    canSeeOrders(req);
    return optical.workshopSummary(ctx);
  });
  app.get(`${base}/glasses/technicians`, async (req) => {
    canSeeOrders(req);
    return optical.technicians(ctx);
  });
  app.post(`${base}/glasses`, async (req) => optical.createOrder(ctx, A(req), GlassesOrderInput.parse(req.body), approval(req)));
  app.get(`${base}/glasses/:id`, async (req) => {
    canSeeOrders(req);
    return optical.getOrder(ctx, p(req).id!);
  });
  app.put(`${base}/glasses/:id`, async (req) => optical.updateQuote(ctx, A(req), p(req).id!, GlassesOrderInput.parse(req.body), approval(req)));
  app.post(`${base}/glasses/:id/confirm`, async (req) => optical.confirmOrder(ctx, A(req), p(req).id!, GlassesConfirmInput.parse(req.body), key(req), approval(req)));
  app.post(`${base}/glasses/:id/payments`, async (req) => optical.payOrder(ctx, A(req), p(req).id!, GlassesPayInput.parse(req.body), key(req)));
  app.post(`${base}/glasses/:id/assign`, async (req) => optical.assignTechnician(ctx, A(req), p(req).id!, GlassesAssignInput.parse(req.body).technicianId));
  app.post(`${base}/glasses/:id/fitted`, async (req) => optical.markFitted(ctx, A(req), p(req).id!, (req.body as { note?: string } | null)?.note ?? null));
  app.post(`${base}/glasses/:id/qc`, async (req) => optical.qcOrder(ctx, A(req), p(req).id!, GlassesQcInput.parse(req.body)));
  app.post(`${base}/glasses/:id/deliver`, async (req) => optical.deliverOrder(ctx, A(req), p(req).id!, GlassesDeliverInput.parse(req.body).payments, key(req)));
  app.post(`${base}/glasses/:id/cancel`, async (req) => optical.cancelOrder(ctx, A(req), p(req).id!, GlassesCancelInput.parse(req.body), key(req), approval(req)));
  app.post(`${base}/glasses/:id/warranty`, async (req) => optical.warrantyClaim(ctx, A(req), p(req).id!, WarrantyClaimInput.parse(req.body), key(req), approval(req)));

  // ---------- Đặt tròng nhà cung cấp
  app.get(`${base}/lens-orders`, async (req) => {
    canSeeOrders(req);
    return optical.listLensOrders(ctx, q(req).status);
  });
  app.post(`${base}/lens-orders/:id/receive`, async (req) => optical.receiveLensOrder(ctx, A(req), p(req).id!, LensReceiveInput.parse(req.body)));

  // ---------- Nhắc khám lại
  app.get(`${base}/rechecks`, async (req, reply) => {
    need(req, 'customers.read');
    const data = optical.listRechecks(ctx, { includeContacted: q(req).all === '1' });
    if (q(req).format) {
      const lang = reqLang(req);
      return exportSheet(
        reply,
        {
          title: 'Nhac kham lai',
          columns: [
            { key: 'customerCode', header: 'Mã khách' },
            { key: 'customerName', header: 'Khách hàng' },
            { key: 'phone', header: 'Điện thoại' },
            { key: 'examNo', header: 'Lần đo' },
            { key: 'examAt', header: 'Ngày đo', type: 'date' },
            { key: 'recheckDate', header: 'Hẹn khám lại' },
          ],
          rows: data.items as any,
        },
        q(req).format!,
        translate(lang, 'nhac-kham-lai'),
        lang,
      );
    }
    return data;
  });
  app.post(`${base}/rechecks/contacts`, async (req) => optical.addRecheckContact(ctx, A(req), RecheckContactInput.parse(req.body)));

  // ---------- Lãi từng đơn
  app.get(`${base}/reports/glasses-profit`, async (req, reply) => {
    need(req, 'reports.view');
    const data = optical.profitReport(ctx, range(req).from, range(req).to);
    if (q(req).format) {
      const lang = reqLang(req);
      return exportSheet(
        reply,
        {
          title: 'Lai don kinh',
          columns: [
            { key: 'orderNo', header: 'Mã đơn' },
            { key: 'deliveredAt', header: 'Ngày giao', type: 'datetime' },
            { key: 'customerName', header: 'Khách hàng' },
            { key: 'revenueMinor', header: 'Doanh thu', type: 'money' },
            { key: 'costMinor', header: 'Giá vốn + chi phí', type: 'money' },
            { key: 'profitMinor', header: 'Lãi', type: 'money' },
            { key: 'remakeCount', header: 'Số lần làm lại', type: 'number' },
          ],
          rows: data.rows as any,
        },
        q(req).format!,
        translate(lang, 'lai-don-kinh'),
        lang,
      );
    }
    return data;
  });

  // Phiếu in đơn kính (dữ liệu cho bản in phía giao diện)
  app.get(`${base}/glasses/:id/print`, async (req) => {
    canSeeOrders(req);
    const o = optical.getOrder(ctx, p(req).id!);
    const eye = (e: typeof o.od) => ({ sph: formatPower(e.sph), cyl: formatPower(e.cyl), axis: e.axis ?? '', add: formatPower(e.add) });
    return { ...o, rxText: { od: eye(o.od), os: eye(o.os), pd: formatPd(o.pdX10) } };
  });
}
