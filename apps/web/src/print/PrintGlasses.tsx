// SPDX-License-Identifier: GPL-3.0-or-later
// Phiếu đơn kính: bản giao khách (giá, cọc, hẹn lấy, bảo hành) hoặc phiếu gia công cho thợ (?kind=work, không có giá).
import { useParams, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { GLASSES_STATUS_LABEL } from '@optical/shared';
import { api } from '../lib/api.ts';
import { d, dIso, dt, money, methodLabel } from '../lib/format.ts';
import { EYE_LABEL, PAY_KIND_LABEL } from '../lib/optical.ts';
import { t } from '../lib/i18n.ts';
import { Line, PrintShell } from './PrintShell.tsx';

export default function PrintGlasses() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const work = sp.get('kind') === 'work';
  const q = useQuery({ queryKey: ['print-glasses', id], queryFn: () => api.get<any>(`/glasses/${id}/print`) });
  const o = q.data;
  return (
    <PrintShell ready={!!o}>
      {() =>
        o && (
          <>
            <div className="c big">{work ? t('PHIẾU GIA CÔNG KÍNH') : t('PHIẾU ĐƠN KÍNH')}</div>
            <div className="c">{t('Số: {no}', { no: o.orderNo })}</div>
            <div className="c">{dt(o.createdAt)}</div>
            <hr />
            <div>{t('Khách hàng: {name}', { name: o.customer.name })}</div>
            {o.customer.phone && <div>{t('ĐT: {phone}', { phone: o.customer.phone })}</div>}
            <div>{t('Trạng thái: {s}', { s: t(GLASSES_STATUS_LABEL[o.status as keyof typeof GLASSES_STATUS_LABEL]) })}</div>
            {o.dueAt && <div className="b">{t('Hẹn lấy: {at}', { at: dt(o.dueAt) })}</div>}
            {o.exam && (
              <>
                <hr />
                <div className="b">{t('Thông số (lần đo {no}, {at})', { no: o.exam.examNo, at: d(o.exam.examAt) })}</div>
                <table>
                  <tbody>
                    <tr>
                      <td></td>
                      <td>SPH</td>
                      <td>CYL</td>
                      <td>AXIS</td>
                      <td>ADD</td>
                    </tr>
                    {(['od', 'os'] as const).map((e) => (
                      <tr key={e}>
                        <td>{e.toUpperCase()}</td>
                        <td>{o.rxText[e].sph}</td>
                        <td>{o.rxText[e].cyl}</td>
                        <td>{o.rxText[e].axis}</td>
                        <td>{o.rxText[e].add}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div>PD: {o.rxText.pd}</div>
                <div>{t('Người đo: {name}', { name: o.exam.examinerName })}</div>
              </>
            )}
            <hr />
            {o.items.map((i: any) => (
              <div key={i.id}>
                <div>
                  {i.description}
                  {i.kind === 'lens' && i.eye ? ` (${t(EYE_LABEL[i.eye as 'od' | 'os'])})` : ''}
                </div>
                {work ? (
                  <div>
                    {[i.lensIndex, i.lensCoating, i.source === 'supplier' ? t('Tròng đặt NCC') : null].filter(Boolean).join(' · ')} · SL {i.qtyMilli / 1000}
                  </div>
                ) : (
                  <Line l={`${i.qtyMilli / 1000} x ${money(i.unitPriceMinor)}`} r={money(i.lineTotalMinor)} />
                )}
              </div>
            ))}
            {work ? (
              <>
                <hr />
                <div>{t('Thợ lắp: {name}', { name: o.technicianName ?? '' })}</div>
                {o.note && <div>{t('Ghi chú: {note}', { note: o.note })}</div>}
                <div className="row" style={{ marginTop: 16 }}>
                  <span>{t('Thợ lắp ký')}</span>
                  <span>{t('Người kiểm tra ký')}</span>
                </div>
                <div style={{ height: 40 }} />
              </>
            ) : (
              <>
                <hr />
                {o.discountMinor > 0 && <Line l={t('Giảm giá')} r={`-${money(o.discountMinor)}`} />}
                <Line l={t('Tổng đơn')} r={money(o.totalMinor)} b />
                {o.payments.map((p: any) => (
                  <Line key={p.id} l={`${t(PAY_KIND_LABEL[p.kind] ?? p.kind)} (${methodLabel(p.method)})`} r={money(p.amountMinor)} />
                ))}
                <Line l={t('Còn lại')} r={money(o.remainMinor)} b />
                {(o.frameWarrantyUntil || o.lensWarrantyUntil) && (
                  <>
                    <hr />
                    {o.frameWarrantyUntil && <div>{t('Bảo hành gọng đến {d}', { d: dIso(o.frameWarrantyUntil) })}</div>}
                    {o.lensWarrantyUntil && <div>{t('Bảo hành tròng đến {d}', { d: dIso(o.lensWarrantyUntil) })}</div>}
                  </>
                )}
                <hr />
                <div className="c">{t('Vui lòng mang phiếu này khi đến lấy kính.')}</div>
                <div className="c">{t('Thông số đo do cửa hàng ghi nhận, không thay chẩn đoán của bác sĩ nhãn khoa.')}</div>
              </>
            )}
          </>
        )
      }
    </PrintShell>
  );
}
