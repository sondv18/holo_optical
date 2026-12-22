// SPDX-License-Identifier: GPL-3.0-or-later
// Đơn kính: danh sách theo trạng thái, lập / sửa báo giá (gọng + tròng theo mắt), chi tiết với các bước
// chốt cọc → chờ tròng → đang lắp → kiểm tra → chờ lấy → giao, làm lại, bảo hành, hủy.
import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Download, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { GLASSES_STATUS_LABEL, minDeposit, type GlassesStatus, type ProductDto } from '@optical/shared';
import { api, download, errMsg, newIdemKey } from '../lib/api.ts';
import { d, dIso, dt, money, methodLabel, todayIso } from '../lib/format.ts';
import { ACTION_LABEL, EYE_LABEL, PAY_KIND_LABEL, productSpec, pw, STATUS_COLOR } from '../lib/optical.ts';
import { printUrl } from '../lib/print.ts';
import { toast, useApp } from '../lib/store.ts';
import { t } from '../lib/i18n.ts';
import { Alert, Badge, Button, Card, Checkbox, Field, Input, Modal, MoneyInput, PageHeader, Select, Stat, Table, Tabs, Textarea } from '../components/ui.tsx';
import { LocalDateTimeInput } from '../components/TimeInput.tsx';
import { afterGlassesSaved } from '../lib/glassesCache.ts';
import { RxTable } from './Eyecare.tsx';

type Filter = 'open' | GlassesStatus | 'all';

export default function Glasses() {
  const nav = useNavigate();
  const can = useApp((s) => s.can);
  const [filter, setFilter] = useState<Filter>('open');
  const [q, setQ] = useState('');
  const [overdue, setOverdue] = useState(false);
  const [mine, setMine] = useState(false);
  const qs = `status=${filter === 'all' ? '' : filter}&q=${encodeURIComponent(q)}${overdue ? '&overdue=1' : ''}${mine ? '&mine=1' : ''}`;
  const list = useQuery({ queryKey: ['glasses', qs], queryFn: () => api.get<any[]>(`/glasses?${qs}`) });
  const sum = useQuery({ queryKey: ['glasses-summary'], queryFn: () => api.get<any>('/glasses/summary') });
  const c = sum.data?.counts ?? {};
  return (
    <div>
      <PageHeader
        title={t('Đơn kính & gia công')}
        actions={
          <>
            <Button variant="outline" onClick={() => void download(`/glasses?${qs}&format=xlsx`, 'don-kinh.xlsx')}>
              <Download size={16} /> {t('Xuất Excel')}
            </Button>
            {can('glasses.create') && (
              <Button data-tour="glasses-new" onClick={() => nav('/glasses/new')}>
                <Plus size={16} /> {t('Lập đơn kính')}
              </Button>
            )}
          </>
        }
      />
      <div data-tour="glasses-stats" className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label={t('Chờ tròng')} value={c.waiting_lens ?? 0} sub={t('{n} phiếu đặt tròng chưa nhận', { n: sum.data?.lensWaiting ?? 0 })} />
        <Stat label={t('Đang lắp')} value={c.fitting ?? 0} />
        <Stat label={t('Kiểm tra')} value={c.checking ?? 0} />
        <Stat label={t('Chờ lấy')} value={c.ready ?? 0} />
        <Stat label={t('Trễ hẹn')} value={sum.data?.overdue ?? 0} tone={sum.data?.overdue ? 'red' : undefined} />
      </div>
      <div data-tour="glasses-filter" className="mb-3 flex flex-wrap items-center gap-2">
        <Tabs
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'open', label: t('Đang xử lý') },
            { value: 'quote', label: t('Báo giá') },
            { value: 'waiting_lens', label: t('Chờ tròng') },
            { value: 'fitting', label: t('Đang lắp') },
            { value: 'checking', label: t('Kiểm tra') },
            { value: 'ready', label: t('Chờ lấy') },
            { value: 'delivered', label: t('Đã giao') },
            { value: 'cancelled', label: t('Đã hủy') },
            { value: 'all', label: t('Tất cả') },
          ]}
        />
        <div className="relative">
          <Search size={16} className="absolute left-2.5 top-2.5 text-slate-400" />
          <Input className="w-64 pl-8" placeholder={t('Mã đơn, tên khách, số điện thoại…')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Checkbox checked={overdue} onChange={setOverdue} label={t('Chỉ đơn trễ hẹn')} />
        {can('glasses.workshop') && <Checkbox checked={mine} onChange={setMine} label={t('Việc của tôi')} />}
      </div>
      <div data-tour="glasses-list">
      <Table
        rows={list.data ?? []}
        rowKey={(r: any) => r.id}
        onRow={(r: any) => nav(`/glasses/${r.id}`)}
        empty={t('Không có đơn kính')}
        columns={[
          {
            key: 'c',
            primary: true,
            header: t('Khách hàng'),
            render: (r: any) => (
              <div>
                <div className="font-medium">{r.customerName}</div>
                <div className="text-xs text-slate-500">
                  <span className="font-mono">{r.orderNo}</span> · {r.customerPhone ?? ''}
                </div>
              </div>
            ),
          },
          { key: 's', header: t('Gọng + tròng'), render: (r: any) => <span className="text-xs">{r.summary}</span> },
          {
            key: 'st',
            header: t('Trạng thái'),
            render: (r: any) => (
              <span className="flex flex-wrap gap-1">
                <Badge color={STATUS_COLOR[r.status as GlassesStatus]}>{t(GLASSES_STATUS_LABEL[r.status as GlassesStatus])}</Badge>
                {r.overdue && <Badge color="red">{t('Trễ hẹn')}</Badge>}
                {r.remakeCount > 0 && <Badge color="amber">{t('Làm lại {n}', { n: r.remakeCount })}</Badge>}
              </span>
            ),
          },
          { key: 'due', header: t('Hẹn lấy'), render: (r: any) => (r.dueAt ? dt(r.dueAt) : '—') },
          { key: 'tech', header: t('Thợ lắp'), render: (r: any) => r.technicianName ?? '—' },
          { key: 'tot', header: t('Tổng'), align: 'right', render: (r: any) => <span className="whitespace-nowrap">{money(r.totalMinor)}</span> },
          { key: 'rem', header: t('Còn lại'), align: 'right', render: (r: any) => (r.remainMinor ? <b className="whitespace-nowrap">{money(r.remainMinor)}</b> : '—') },
        ]}
      />
      </div>
    </div>
  );
}

// ======================================================================================== Form báo giá
type Line = {
  kind: 'frame' | 'lens' | 'service' | 'other';
  eye: 'od' | 'os' | null;
  source: 'stock' | 'supplier' | 'none';
  productUnitId: string | null;
  supplierId: string | null;
  description: string;
  lensIndex: string;
  lensCoating: string;
  qtyMilli: number;
  unitPriceMinor: number | null;
  unitCostMinor: number | null;
  stockLabel?: string;
};
const blank = (kind: Line['kind'], eye: Line['eye'] = null): Line => ({
  kind,
  eye,
  source: kind === 'service' || kind === 'other' ? 'none' : 'stock',
  productUnitId: null,
  supplierId: null,
  description: '',
  lensIndex: '',
  lensCoating: '',
  qtyMilli: 1000,
  unitPriceMinor: null,
  unitCostMinor: null,
});

export function GlassesForm() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const existing = useQuery({ queryKey: ['glasses-order', id], queryFn: () => api.get<any>(`/glasses/${id}`), enabled: !!id });
  const [customerId, setCustomerId] = useState<string | null>(sp.get('customer'));
  const [examId, setExamId] = useState<string | null>(sp.get('exam'));
  const [lines, setLines] = useState<Line[]>([blank('frame'), blank('lens', 'od'), blank('lens', 'os')]);
  const [discount, setDiscount] = useState<number | null>(0);
  const [discountReason, setDiscountReason] = useState('');
  const [due, setDue] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cq, setCq] = useState('');

  useEffect(() => {
    const o = existing.data;
    if (!o) return;
    setCustomerId(o.customer.id);
    setExamId(o.exam?.id ?? null);
    setLines(
      o.items.map((i: any) => ({
        kind: i.kind,
        eye: i.eye,
        source: i.source,
        productUnitId: i.productUnitId,
        supplierId: i.supplierId,
        description: i.description,
        lensIndex: i.lensIndex ?? '',
        lensCoating: i.lensCoating ?? '',
        qtyMilli: i.qtyMilli,
        unitPriceMinor: i.unitPriceMinor,
        unitCostMinor: i.unitCostMinor,
        stockLabel: i.source === 'stock' ? i.description : undefined,
      })),
    );
    setDiscount(o.discountMinor);
    setDiscountReason(o.discountReason ?? '');
    setNote(o.note ?? '');
    if (o.dueAt) setDue(new Date(o.dueAt - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  }, [existing.data]);

  const customers = useQuery({ queryKey: ['customers', cq], queryFn: () => api.get<any>(`/customers?q=${encodeURIComponent(cq)}&limit=20`), enabled: !customerId });
  const cust = useQuery({ queryKey: ['customer', customerId], queryFn: () => api.get<any>(`/customers/${customerId}`), enabled: !!customerId });
  const exams = useQuery({ queryKey: ['exams', customerId], queryFn: () => api.get<any[]>(`/customers/${customerId}/exams`), enabled: !!customerId });
  const validExams = (exams.data ?? []).filter((e) => e.status === 'valid');
  const exam = validExams.find((e) => e.id === examId) ?? null;
  useEffect(() => {
    if (!examId && validExams[0] && !id) setExamId(validExams[0].id);
  }, [validExams, examId, id]);
  const suppliers = useQuery({ queryKey: ['suppliers'], queryFn: () => api.get<any[]>('/suppliers') });

  const subtotal = lines.reduce((a, l) => a + Math.round(((l.unitPriceMinor ?? 0) * l.qtyMilli) / 1000), 0);
  const total = subtotal - (discount ?? 0);
  const setLine = (i: number, patch: Partial<Line>) => setLines(lines.map((l, j) => (i === j ? { ...l, ...patch } : l)));

  const save = async () => {
    setErr(null);
    if (!customerId) return setErr(t('Chọn khách hàng'));
    if (lines.some((l) => l.unitPriceMinor === null)) return setErr(t('Nhập giá cho mọi dòng'));
    setBusy(true);
    try {
      const body = {
        customerId,
        examId,
        items: lines.map((l) => ({
          kind: l.kind,
          eye: l.kind === 'lens' ? l.eye : null,
          source: l.source,
          productUnitId: l.source === 'stock' ? l.productUnitId : null,
          supplierId: l.source === 'supplier' ? l.supplierId : null,
          description: l.description.trim() || null,
          lensIndex: l.lensIndex.trim() || null,
          lensCoating: l.lensCoating.trim() || null,
          qtyMilli: l.qtyMilli,
          unitPriceMinor: l.unitPriceMinor ?? 0,
          unitCostMinor: l.source === 'supplier' ? (l.unitCostMinor ?? 0) : undefined,
        })),
        discountMinor: discount ?? 0,
        discountReason: discountReason.trim() || null,
        dueAt: due ? new Date(due).getTime() : null,
        note: note.trim() || null,
      };
      const r = id ? await api.put<any>(`/glasses/${id}`, body) : await api.post<any>('/glasses', body);
      afterGlassesSaved(qc, r.id);
      toast(t('Đã lưu báo giá'));
      nav(`/glasses/${r.id}`, { replace: true });
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title={id ? t('Sửa báo giá đơn kính') : t('Lập đơn kính')} />
      <div data-tour="gf-customer" className="grid gap-4 lg:grid-cols-2">
        <Card title={t('Khách hàng')}>
          {customerId && cust.data ? (
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{cust.data.name}</div>
                <div className="text-xs text-slate-500">{[cust.data.code, cust.data.phone].filter(Boolean).join(' · ')}</div>
              </div>
              {!id && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setCustomerId(null);
                    setExamId(null);
                  }}
                >
                  {t('Đổi khách')}
                </Button>
              )}
            </div>
          ) : (
            <div>
              <Input autoFocus placeholder={t('Tên, số điện thoại, mã khách…')} value={cq} onChange={(e) => setCq(e.target.value)} />
              <div className="mt-2 max-h-48 overflow-auto">
                {(customers.data?.items ?? []).map((c: any) => (
                  <button key={c.id} className="block w-full rounded px-2 py-1 text-left text-sm hover:bg-slate-50" onClick={() => setCustomerId(c.id)}>
                    {c.name} <span className="text-xs text-slate-500">{c.phone ?? ''}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
        <Card title={t('Kết quả đo dùng cho đơn')}>
          {customerId ? (
            validExams.length ? (
              <div className="space-y-2">
                <Select value={examId ?? ''} onChange={(e) => setExamId(e.target.value || null)}>
                  <option value="">{t('— Không dùng (đơn chỉ có gọng / dịch vụ) —')}</option>
                  {validExams.map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.examNo} · {d(e.examAt)} · {e.examinerName}
                    </option>
                  ))}
                </Select>
                {exam && <RxTable od={exam.od} os={exam.os} pdX10={exam.pdX10} />}
              </div>
            ) : (
              <Alert kind="warn">{t('Khách chưa có kết quả đo. Ghi kết quả đo ở màn Khách hàng & đo mắt trước khi lập đơn có tròng.')}</Alert>
            )
          ) : (
            <div className="text-sm text-slate-400">{t('Chọn khách trước')}</div>
          )}
        </Card>
      </div>

      <div data-tour="gf-lines">
      <Card
        title={t('Gọng, tròng, dịch vụ')}
        actions={
          <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => setLines([...lines, blank('frame')])}>
              + {t('Gọng')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setLines([...lines, blank('lens', 'od')])}>
              + {t('Tròng')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setLines([...lines, blank('service')])}>
              + {t('Dịch vụ / khác')}
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          {lines.map((l, i) => (
            <LineEditor key={i} line={l} exam={exam} suppliers={suppliers.data ?? []} onChange={(p) => setLine(i, p)} onRemove={() => setLines(lines.filter((_, j) => j !== i))} />
          ))}
        </div>
      </Card>
      </div>

      <div data-tour="gf-money">
      <Card title={t('Tiền và hẹn lấy')}>
        <div className="grid gap-3 md:grid-cols-4">
          <Field label={t('Giảm giá (đ)')}>
            <MoneyInput value={discount} onChange={setDiscount} />
          </Field>
          <Field label={t('Lý do giảm giá')}>
            <Input value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} disabled={!discount} />
          </Field>
          <Field label={t('Hẹn lấy kính')}>
            <LocalDateTimeInput value={due} min={todayIso()} onChange={setDue} />
          </Field>
          <Field label={t('Ghi chú')}>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        <div className="mt-3 flex items-center justify-end gap-6 text-sm">
          <span>
            {t('Tạm tính')}: <b>{money(subtotal)}</b>
          </span>
          <span className="text-lg">
            {t('Tổng đơn')}: <b className="text-brand-700">{money(total)}</b>
          </span>
        </div>
        {err && (
          <div className="mt-3">
            <Alert kind="error">{err}</Alert>
          </div>
        )}
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => nav(-1)}>
            {t('Hủy')}
          </Button>
          <Button data-tour="gf-save" onClick={() => void save()} loading={busy} disabled={!customerId || !lines.length}>
            {t('Lưu báo giá')}
          </Button>
        </div>
      </Card>
      </div>
    </div>
  );
}

function LineEditor({ line: l, exam, suppliers, onChange, onRemove }: { line: Line; exam: any; suppliers: any[]; onChange: (p: Partial<Line>) => void; onRemove: () => void }) {
  const eyeRx = l.kind === 'lens' && l.eye && exam ? exam[l.eye] : null;
  const [q, setQ] = useState('');
  const kind = l.kind === 'frame' ? 'frame' : l.kind === 'lens' ? 'lens' : '';
  const powerQs = l.kind === 'lens' && eyeRx ? `&sph=${eyeRx.sph ?? 0}&cyl=${eyeRx.cyl ?? 0}` : '';
  const search = useQuery({
    queryKey: ['products-pick', kind, q, powerQs],
    queryFn: () => api.get<{ items: ProductDto[] }>(`/products?q=${encodeURIComponent(q)}${kind ? `&kind=${kind}` : ''}${powerQs}&limit=20`),
    enabled: l.source === 'stock' && !l.productUnitId && (l.kind !== 'lens' || !!eyeRx),
  });
  const pickProduct = (p: ProductDto) => {
    const u = p.units.find((x) => x.isBase) ?? p.units[0]!;
    onChange({ productUnitId: u.id, unitPriceMinor: u.retailPriceMinor, stockLabel: `${p.name}`, description: '' });
  };
  return (
    <div className="rounded-lg border border-slate-200 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="w-36"><Select value={l.kind} onChange={(e) => onChange({ ...blank(e.target.value as Line['kind'], e.target.value === 'lens' ? 'od' : null) })}>
          <option value="frame">{t('Gọng')}</option>
          <option value="lens">{t('Tròng')}</option>
          <option value="service">{t('Dịch vụ')}</option>
          <option value="other">{t('Khác')}</option>
        </Select></div>
        {l.kind === 'lens' && (
          <div className="w-40"><Select value={l.eye ?? 'od'} onChange={(e) => onChange({ eye: e.target.value as 'od' | 'os', productUnitId: null, stockLabel: undefined })}>
            <option value="od">{t(EYE_LABEL.od)}</option>
            <option value="os">{t(EYE_LABEL.os)}</option>
          </Select></div>
        )}
        {(l.kind === 'frame' || l.kind === 'lens') && (
          <div className="w-44"><Select value={l.source} onChange={(e) => onChange({ source: e.target.value as Line['source'], productUnitId: null, stockLabel: undefined })}>
            <option value="stock">{t('Có sẵn trong kho')}</option>
            <option value="supplier">{t('Đặt nhà cung cấp')}</option>
          </Select></div>
        )}
        {eyeRx && (
          <span className="text-xs text-slate-500">
            {t('Độ trên kết quả đo')}: SPH {pw(eyeRx.sph)} · CYL {pw(eyeRx.cyl)} · AXIS {eyeRx.axis ?? '—'}
          </span>
        )}
        <button className="ml-auto text-slate-400 hover:text-red-600" onClick={onRemove} title={t('Xóa dòng')}>
          <Trash2 size={16} />
        </button>
      </div>
      <div className="grid gap-2 md:grid-cols-6">
        {l.source === 'stock' && (
          <div className="md:col-span-3">
            {l.productUnitId ? (
              <div className="flex items-center gap-2 text-sm">
                <b>{l.stockLabel}</b>
                <Button size="sm" variant="ghost" onClick={() => onChange({ productUnitId: null, stockLabel: undefined })}>
                  {t('Đổi')}
                </Button>
              </div>
            ) : l.kind === 'lens' && !eyeRx ? (
              <div className="text-xs text-amber-700">{t('Chọn kết quả đo có thông số mắt này để chọn tròng đúng độ.')}</div>
            ) : (
              <div>
                <Input placeholder={l.kind === 'lens' ? t('Tìm tròng đúng độ trong kho…') : t('Tìm hàng trong kho…')} value={q} onChange={(e) => setQ(e.target.value)} />
                <div className="mt-1 max-h-40 overflow-auto">
                  {(search.data?.items ?? []).map((p) => (
                    <button key={p.id} className="block w-full rounded px-2 py-1 text-left text-xs hover:bg-slate-50" onClick={() => pickProduct(p)}>
                      <b>{p.name}</b> · {productSpec(p)} · {t('Tồn')} {p.qtyOnHandMilli / 1000} · {money(p.units[0]?.retailPriceMinor)}
                    </button>
                  ))}
                  {search.data && !search.data.items.length && <div className="px-2 py-1 text-xs text-slate-400">{l.kind === 'lens' ? t('Không có tròng đúng độ trong kho, hãy chọn Đặt nhà cung cấp.') : t('Không tìm thấy')}</div>}
                </div>
              </div>
            )}
          </div>
        )}
        {l.source === 'supplier' && (
          <>
            <Field label={t('Nhà cung cấp')}>
              <Select value={l.supplierId ?? ''} onChange={(e) => onChange({ supplierId: e.target.value || null })}>
                <option value="">{t('— Chọn —')}</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            {l.kind === 'lens' && (
              <>
                <Field label={t('Chiết suất')}>
                  <Input value={l.lensIndex} onChange={(e) => onChange({ lensIndex: e.target.value })} list="lens-index-list" placeholder="1.60" />
                  <datalist id="lens-index-list">
                    {['1.50', '1.56', '1.60', '1.67', '1.74'].map((x) => (
                      <option key={x} value={x} />
                    ))}
                  </datalist>
                </Field>
                <Field label={t('Lớp phủ')}>
                  <Input value={l.lensCoating} onChange={(e) => onChange({ lensCoating: e.target.value })} />
                </Field>
              </>
            )}
            <Field label={t('Giá vốn dự kiến')}>
              <MoneyInput value={l.unitCostMinor} onChange={(v) => onChange({ unitCostMinor: v })} />
            </Field>
          </>
        )}
        {(l.source !== 'stock' || l.kind === 'service' || l.kind === 'other') && (
          <Field label={t('Mô tả')} className={l.source === 'none' ? 'md:col-span-3' : ''}>
            <Input value={l.description} onChange={(e) => onChange({ description: e.target.value })} />
          </Field>
        )}
        <Field label={t('Số lượng')}>
          <Input inputMode="numeric" value={String(l.qtyMilli / 1000)} onChange={(e) => onChange({ qtyMilli: Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 1) * 1000 })} />
        </Field>
        <Field label={t('Đơn giá')}>
          <MoneyInput value={l.unitPriceMinor} onChange={(v) => onChange({ unitPriceMinor: v })} />
        </Field>
      </div>
    </div>
  );
}

// ======================================================================================== Chi tiết đơn
type Act = 'confirm' | 'pay' | 'assign' | 'qc' | 'deliver' | 'cancel' | 'warranty' | null;

export function GlassesDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const q = useQuery({ queryKey: ['glasses-order', id], queryFn: () => api.get<any>(`/glasses/${id}`) });
  const [act, setAct] = useState<Act>(null);
  const o = q.data;
  const refresh = (data?: any) => afterGlassesSaved(qc, id!, data || undefined);
  const simple = async (path: string, body: unknown = {}) => {
    try {
      refresh(await api.post(`/glasses/${id}/${path}`, body));
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  if (!o) return null;
  const st = o.status as GlassesStatus;
  return (
    <div className="space-y-4">
      <PageHeader
        title={`${t('Đơn kính')} ${o.orderNo}`}
        actions={
          <div data-tour="glasses-actions" className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void printUrl(`/print/glasses/${o.id}`)}>
              <Printer size={16} /> {t('In phiếu')}
            </Button>
            {!['quote', 'cancelled'].includes(st) && (
              <Button variant="outline" onClick={() => void printUrl(`/print/glasses/${o.id}?kind=work`)}>
                <Printer size={16} /> {t('Phiếu gia công')}
              </Button>
            )}
            {st === 'quote' && can('glasses.create') && (
              <>
                <Button variant="outline" onClick={() => nav(`/glasses/${o.id}/edit`)}>
                  {t('Sửa báo giá')}
                </Button>
                <Button onClick={() => setAct('confirm')}>{t('Chốt đơn, thu cọc')}</Button>
              </>
            )}
            {['waiting_lens', 'fitting', 'checking', 'ready'].includes(st) && can('glasses.create') && o.remainMinor > 0 && st !== 'ready' && (
              <Button variant="outline" onClick={() => setAct('pay')}>
                {t('Thu thêm')}
              </Button>
            )}
            {['waiting_lens', 'fitting', 'checking'].includes(st) && (can('glasses.workshop') || can('glasses.qc')) && (
              <Button variant="outline" onClick={() => setAct('assign')}>
                {t('Phân công thợ')}
              </Button>
            )}
            {st === 'fitting' && can('glasses.workshop') && <Button onClick={() => void simple('fitted')}>{t('Báo lắp xong')}</Button>}
            {st === 'checking' && can('glasses.qc') && <Button onClick={() => setAct('qc')}>{t('Kiểm tra thành phẩm')}</Button>}
            {st === 'ready' && can('glasses.create') && <Button onClick={() => setAct('deliver')}>{t('Giao kính, thu đủ')}</Button>}
            {st === 'delivered' && <Button variant="outline" onClick={() => setAct('warranty')}>{t('Bảo hành')}</Button>}
            {!['delivered', 'cancelled'].includes(st) && (
              <Button variant="danger" onClick={() => setAct('cancel')}>
                {t('Hủy đơn kính')}
              </Button>
            )}
          </div>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title={t('Khách hàng')}>
          <button className="font-medium text-brand-700 hover:underline" onClick={() => nav(`/eyecare?c=${o.customer.id}`)}>
            {o.customer.name}
          </button>
          <div className="text-sm text-slate-500">{[o.customer.code, o.customer.phone].filter(Boolean).join(' · ')}</div>
          <div className="mt-2 flex flex-wrap gap-1">
            <Badge color={STATUS_COLOR[st]}>{t(GLASSES_STATUS_LABEL[st])}</Badge>
            {o.remakeCount > 0 && <Badge color="amber">{t('Làm lại {n}', { n: o.remakeCount })}</Badge>}
          </div>
          <div className="mt-2 space-y-0.5 text-sm">
            <div>
              {t('Hẹn lấy')}: {o.dueAt ? dt(o.dueAt) : '—'}
            </div>
            <div>
              {t('Thợ lắp')}: {o.technicianName ?? '—'}
              {o.fittedByName ? ` · ${t('người lắp')} ${o.fittedByName}` : ''}
            </div>
            {o.frameWarrantyUntil && <div>{t('Bảo hành gọng đến {d}', { d: dIso(o.frameWarrantyUntil) })}</div>}
            {o.lensWarrantyUntil && <div>{t('Bảo hành tròng đến {d}', { d: dIso(o.lensWarrantyUntil) })}</div>}
            {o.cancelReason && <div className="text-red-600">{t('Lý do hủy: {r}', { r: o.cancelReason })}</div>}
          </div>
        </Card>
        <Card title={o.exam ? t('Thông số theo lần đo {no}', { no: o.exam.examNo }) : t('Thông số')} className="lg:col-span-2">
          {o.exam ? (
            <>
              <RxTable od={o.od} os={o.os} pdX10={o.pdX10} />
              <div className="mt-1 text-xs text-slate-500">{t('Người đo {who} · {at}', { who: o.exam.examinerName, at: d(o.exam.examAt) })}</div>
            </>
          ) : (
            <div className="text-sm text-slate-500">{t('Đơn không có tròng theo độ')}</div>
          )}
        </Card>
      </div>
      <Card title={t('Gọng, tròng, dịch vụ')}>
        <Table
          rows={o.items}
          rowKey={(r: any) => r.id}
          columns={[
            { key: 'n', header: '#', render: (r: any) => r.lineNo },
            {
              key: 'd',
              primary: true,
              header: t('Mô tả'),
              render: (r: any) => (
                <div>
                  <div className="font-medium">{r.description}</div>
                  <div className="text-xs text-slate-500">
                    {[r.kind === 'lens' && r.eye ? t(EYE_LABEL[r.eye as 'od' | 'os']) : null, r.lensIndex, r.lensCoating, r.kind === 'lens' ? `SPH ${pw(r.sphCdpt)} CYL ${pw(r.cylCdpt)}` : null].filter(Boolean).join(' · ')}
                  </div>
                </div>
              ),
            },
            { key: 's', header: t('Nguồn'), render: (r: any) => (r.source === 'stock' ? t('Kho') : r.source === 'supplier' ? t('Đặt {s}', { s: r.supplierName ?? '' }) : '—') },
            { key: 'q', header: t('SL'), align: 'right', render: (r: any) => r.qtyMilli / 1000 },
            { key: 'p', header: t('Đơn giá'), align: 'right', render: (r: any) => money(r.unitPriceMinor) },
            { key: 't', header: t('Thành tiền'), align: 'right', render: (r: any) => money(r.lineTotalMinor) },
            ...(can('reports.view') ? [{ key: 'c', header: t('Giá vốn'), align: 'right' as const, render: (r: any) => money(r.costMinor) }] : []),
          ]}
        />
        <div className="mt-3 grid gap-1 text-right text-sm">
          {o.discountMinor > 0 && (
            <div>
              {t('Giảm giá')}: −{money(o.discountMinor)} <span className="text-slate-500">({o.discountReason})</span>
            </div>
          )}
          <div className="text-base">
            {t('Tổng đơn')}: <b>{money(o.totalMinor)}</b>
          </div>
          <div>
            {t('Đã thu')}: {money(o.paidMinor)} · {t('Còn lại')}: <b className="text-brand-700">{money(o.remainMinor)}</b>
          </div>
          {can('reports.view') && (
            <div className="text-slate-500">
              {t('Giá vốn + chi phí')}: {money(o.profit.costMinor)} · {t('Lãi đơn')}: <b>{money(o.profit.profitMinor)}</b>
              {o.extraCostMinor > 0 && ` · ${t('chi phí làm lại {m}', { m: money(o.extraCostMinor) })}`}
            </div>
          )}
        </div>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <div data-tour="glasses-progress">
        <Card title={t('Tiến trình')}>
          <ol className="space-y-1 text-sm">
            {o.events.map((e: any, i: number) => (
              <li key={i} className="flex gap-2">
                <span className="w-32 shrink-0 text-xs text-slate-500">{dt(e.at)}</span>
                <span>
                  <b>{t(ACTION_LABEL[e.action] ?? e.action)}</b> · {e.actorName}
                  {e.approverName ? ` · ${t('duyệt: {n}', { n: e.approverName })}` : ''}
                  {e.note ? <span className="text-slate-500"> · {e.note}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </Card>
        </div>
        <Card title={t('Thu tiền, đặt tròng, bảo hành')}>
          <div className="space-y-2 text-sm">
            {o.payments.map((p: any) => (
              <div key={p.id} className="flex justify-between">
                <span>
                  <span className="font-mono text-xs">{p.docNo}</span> · {t(PAY_KIND_LABEL[p.kind] ?? p.kind)} · {methodLabel(p.method)}
                </span>
                <b className={p.amountMinor < 0 ? 'text-red-600' : ''}>{money(p.amountMinor)}</b>
              </div>
            ))}
            {o.lensOrders.map((l: any) => (
              <div key={l.id} className="flex justify-between">
                <span>
                  <span className="font-mono text-xs">{l.lensOrderNo}</span> · {l.description} ({l.eye ? t(EYE_LABEL[l.eye as 'od' | 'os']) : ''}) · {l.supplierName}
                </span>
                <Badge color={l.status === 'received' ? 'green' : l.status === 'cancelled' ? 'red' : 'amber'}>{t(LENS_STATUS[l.status] ?? l.status)}</Badge>
              </div>
            ))}
            {o.claims.map((c: any) => (
              <div key={c.id}>
                <span className="font-mono text-xs">{c.claimNo}</span> · {c.part === 'frame' ? t('Gọng') : t('Tròng')}: {c.issue} · {c.inWarranty ? t('Trong bảo hành') : t('Hết bảo hành')} · {t(RESOLUTION[c.resolution] ?? c.resolution)}
                {c.feeMinor > 0 && ` · ${t('phí')} ${money(c.feeMinor)}`}
              </div>
            ))}
            {!o.payments.length && !o.lensOrders.length && !o.claims.length && <div className="text-slate-400">{t('Chưa có dữ liệu')}</div>}
          </div>
        </Card>
      </div>
      {act && <ActionDialog act={act} order={o} onClose={() => setAct(null)} onDone={(data) => { refresh(data); setAct(null); }} />}
    </div>
  );
}

export const LENS_STATUS: Record<string, string> = { ordered: 'Đã đặt hàng', received: 'Đã nhận', cancelled: 'Đã hủy' };
const RESOLUTION: Record<string, string> = { repair: 'Sửa chữa', replace: 'Thay mới', refuse: 'Từ chối' };

function ActionDialog({ act, order: o, onClose, onDone }: { act: Exclude<Act, null>; order: any; onClose: () => void; onDone: (data: any) => void }) {
  const [key] = useState(newIdemKey);
  const [amount, setAmount] = useState<number | null>(act === 'deliver' ? o.remainMinor : act === 'confirm' ? minDeposit(o.totalMinor, 30) : act === 'cancel' ? o.paidMinor : null);
  const [method, setMethod] = useState<'cash' | 'bank_transfer' | 'card'>('cash');
  const [reason, setReason] = useState('');
  const [pass, setPass] = useState(true);
  const [redo, setRedo] = useState<'refit' | 'remake_lens'>('refit');
  const [eyes, setEyes] = useState<{ od: boolean; os: boolean }>({ od: true, os: true });
  const [tech, setTech] = useState(o.technicianId ?? '');
  const [part, setPart] = useState<'frame' | 'lens'>('lens');
  const [resolution, setResolution] = useState<'repair' | 'replace' | 'refuse'>('repair');
  const [cost, setCost] = useState<number | null>(0);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const techs = useQuery({ queryKey: ['technicians'], queryFn: () => api.get<any[]>('/glasses/technicians'), enabled: act === 'assign' });
  const settings = useQuery({ queryKey: ['settings'], queryFn: () => api.get<any>('/settings'), enabled: act === 'confirm' });
  const minDep = minDeposit(o.totalMinor, settings.data?.minDepositPct ?? 30);
  const H = { headers: { 'Idempotency-Key': key } };
  const run = async () => {
    setErr(null);
    setBusy(true);
    try {
      let r: any;
      if (act === 'confirm') r = await api.post(`/glasses/${o.id}/confirm`, { expectedVersion: o.version, deposit: amount ? { method, amountMinor: amount } : null }, H);
      else if (act === 'pay') r = await api.post(`/glasses/${o.id}/payments`, { method, amountMinor: amount ?? 0 }, H);
      else if (act === 'assign') r = await api.post(`/glasses/${o.id}/assign`, { technicianId: tech });
      else if (act === 'qc') r = await api.post(`/glasses/${o.id}/qc`, pass ? { pass: true, reason: reason || null } : { pass: false, reason, redo, eyes: (['od', 'os'] as const).filter((e) => eyes[e]) });
      else if (act === 'deliver') r = await api.post(`/glasses/${o.id}/deliver`, { payments: o.remainMinor > 0 ? [{ method, amountMinor: amount ?? 0 }] : [] }, H);
      else if (act === 'cancel') r = await api.post(`/glasses/${o.id}/cancel`, { reason, refundMinor: amount ?? 0, refundMethod: method }, H);
      else if (act === 'warranty') r = await api.post(`/glasses/${o.id}/warranty`, { part, issue: reason, resolution, feeMinor: amount ?? 0, feeMethod: method, costMinor: cost ?? 0 }, H);
      toast(t('Đã cập nhật đơn kính'));
      onDone(r);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const title: Record<string, string> = {
    confirm: 'Chốt đơn, thu cọc',
    pay: 'Thu thêm tiền',
    assign: 'Phân công thợ lắp',
    qc: 'Kiểm tra thành phẩm',
    deliver: 'Giao kính, thu phần còn lại',
    cancel: 'Hủy đơn kính',
    warranty: 'Tiếp nhận bảo hành',
  };
  const methodSel = (
    <Field label={t('Hình thức')}>
      <Select value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
        <option value="cash">{t('Tiền mặt')}</option>
        <option value="bank_transfer">{t('Chuyển khoản')}</option>
        <option value="card">{t('Thẻ')}</option>
      </Select>
    </Field>
  );
  return (
    <Modal
      open
      onClose={onClose}
      title={t(title[act]!)}
      footer={
        <Button onClick={() => void run()} loading={busy} variant={act === 'cancel' ? 'danger' : 'primary'}>
          {t('Xác nhận')}
        </Button>
      }
    >
      <div className="space-y-3">
        {act === 'confirm' && (
          <>
            <Alert>{t('Chốt đơn sẽ trừ kho gọng / tròng có sẵn và tạo phiếu đặt tròng với nhà cung cấp. Đơn đã chốt không sửa được.')}</Alert>
            <div className="text-sm">
              {t('Tổng đơn')}: <b>{money(o.totalMinor)}</b> · {t('Cọc tối thiểu')}: <b>{money(minDep)}</b>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('Tiền cọc')}>
                <MoneyInput value={amount} onChange={setAmount} />
              </Field>
              {methodSel}
            </div>
          </>
        )}
        {act === 'pay' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('Số tiền (còn lại {m})', { m: money(o.remainMinor) })}>
              <MoneyInput value={amount} onChange={setAmount} />
            </Field>
            {methodSel}
          </div>
        )}
        {act === 'assign' && (
          <Field label={t('Thợ lắp')}>
            <Select value={tech} onChange={(e) => setTech(e.target.value)}>
              <option value="">{t('— Chọn —')}</option>
              {(techs.data ?? []).map((u) => (
                <option key={u.id} value={u.id}>
                  {u.fullName}
                </option>
              ))}
            </Select>
          </Field>
        )}
        {act === 'qc' && (
          <>
            <div className="text-sm text-slate-600">{t('Đối chiếu kính thành phẩm với thông số trên đơn (độ, trục, PD, tâm quang, chiều cao lắp).')}</div>
            <div className="flex gap-4">
              <Checkbox checked={pass} onChange={() => setPass(true)} label={t('Đạt')} />
              <Checkbox checked={!pass} onChange={() => setPass(false)} label={t('Không đạt')} />
            </div>
            {!pass && (
              <>
                <Field label={t('Xử lý')}>
                  <Select value={redo} onChange={(e) => setRedo(e.target.value as typeof redo)}>
                    <option value="refit">{t('Tháo lắp lại')}</option>
                    <option value="remake_lens">{t('Làm lại tròng (tròng hỏng tính chi phí)')}</option>
                  </Select>
                </Field>
                {redo === 'remake_lens' && (
                  <div className="flex gap-4">
                    <Checkbox checked={eyes.od} onChange={(v) => setEyes({ ...eyes, od: v })} label={t(EYE_LABEL.od)} />
                    <Checkbox checked={eyes.os} onChange={(v) => setEyes({ ...eyes, os: v })} label={t(EYE_LABEL.os)} />
                  </div>
                )}
              </>
            )}
            <Field label={pass ? t('Ghi chú') : t('Lý do không đạt *')}>
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          </>
        )}
        {act === 'deliver' && (
          <>
            <div className="text-sm">
              {t('Còn lại phải thu')}: <b>{money(o.remainMinor)}</b>
            </div>
            {o.remainMinor > 0 && (
              <div className="grid grid-cols-2 gap-3">
                <Field label={t('Số tiền')}>
                  <MoneyInput value={amount} onChange={setAmount} />
                </Field>
                {methodSel}
              </div>
            )}
          </>
        )}
        {act === 'cancel' && (
          <>
            <Field label={t('Lý do hủy *')}>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('Hoàn cọc (đã thu {m})', { m: money(o.paidMinor) })}>
                <MoneyInput value={amount} onChange={setAmount} />
              </Field>
              {methodSel}
            </div>
            <div className="text-xs text-slate-500">{t('Gọng trả lại kho. Tròng có sẵn chỉ hoàn kho khi chưa lắp.')}</div>
          </>
        )}
        {act === 'warranty' && (
          <>
            <div className="text-sm">
              {t('Bảo hành gọng đến {d}', { d: dIso(o.frameWarrantyUntil) })} · {t('Bảo hành tròng đến {d}', { d: dIso(o.lensWarrantyUntil) })}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('Bộ phận')}>
                <Select value={part} onChange={(e) => setPart(e.target.value as typeof part)}>
                  <option value="lens">{t('Tròng')}</option>
                  <option value="frame">{t('Gọng')}</option>
                </Select>
              </Field>
              <Field label={t('Xử lý')}>
                <Select value={resolution} onChange={(e) => setResolution(e.target.value as typeof resolution)}>
                  <option value="repair">{t('Sửa chữa')}</option>
                  <option value="replace">{t('Thay mới')}</option>
                  <option value="refuse">{t('Từ chối')}</option>
                </Select>
              </Field>
            </div>
            <Field label={t('Tình trạng *')}>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label={t('Phí thu khách')}>
                <MoneyInput value={amount} onChange={setAmount} />
              </Field>
              {methodSel}
              <Field label={t('Chi phí cửa hàng')}>
                <MoneyInput value={cost} onChange={setCost} />
              </Field>
            </div>
          </>
        )}
        {err && <Alert kind="error">{err}</Alert>}
      </div>
    </Modal>
  );
}

// ======================================================================================== Đặt tròng NCC
export function LensOrders() {
  const qc = useQueryClient();
  const can = useApp((s) => s.can);
  const nav = useNavigate();
  const [status, setStatus] = useState('ordered');
  const list = useQuery({ queryKey: ['lens-orders', status], queryFn: () => api.get<any[]>(`/lens-orders?status=${status}`) });
  const [recv, setRecv] = useState<any>(null);
  const [cost, setCost] = useState<number | null>(null);
  const [ref, setRef] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const receive = async () => {
    try {
      await api.post(`/lens-orders/${recv.id}/receive`, { costMinor: cost ?? 0, supplierRef: ref.trim() || null });
      toast(t('Đã nhận tròng'));
      setRecv(null);
      void qc.invalidateQueries({ queryKey: ['lens-orders'] });
      void qc.invalidateQueries({ queryKey: ['glasses'] });
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <div>
      <PageHeader title={t('Đặt tròng nhà cung cấp')} />
      <div data-tour="lens-tabs" className="mb-3">
        <Tabs
          value={status}
          onChange={setStatus}
          items={[
            { value: 'ordered', label: t('Đang chờ') },
            { value: 'received', label: t('Đã nhận') },
            { value: 'cancelled', label: t('Đã hủy') },
            { value: '', label: t('Tất cả') },
          ]}
        />
      </div>
      <div data-tour="lens-list">
      <Table
        rows={list.data ?? []}
        rowKey={(r: any) => r.id}
        empty={t('Không có phiếu đặt tròng')}
        columns={[
          { key: 'n', header: t('Phiếu'), render: (r: any) => <span className="font-mono">{r.lensOrderNo}</span> },
          {
            key: 'o',
            primary: true,
            header: t('Đơn kính'),
            render: (r: any) => (
              <button className="text-left text-brand-700 hover:underline" onClick={() => nav(`/glasses/${r.glassesOrderId}`)}>
                {r.orderNo} · {r.customerName}
              </button>
            ),
          },
          {
            key: 'd',
            header: t('Tròng'),
            render: (r: any) => (
              <span className="text-xs">
                {r.description} · {r.eye ? t(EYE_LABEL[r.eye as 'od' | 'os']) : ''} · SPH {pw(r.sphCdpt)} CYL {pw(r.cylCdpt)}
                {r.reason !== 'initial' && <Badge color="amber">{r.reason === 'remake' ? t('Làm lại') : t('Bảo hành')}</Badge>}
              </span>
            ),
          },
          { key: 's', header: t('Nhà cung cấp'), render: (r: any) => r.supplierName },
          { key: 'at', header: t('Ngày đặt'), render: (r: any) => d(r.orderedAt) },
          { key: 'st', header: t('Trạng thái'), render: (r: any) => <Badge color={r.status === 'received' ? 'green' : r.status === 'cancelled' ? 'red' : 'amber'}>{t(LENS_STATUS[r.status] ?? r.status)}</Badge> },
          { key: 'c', header: t('Giá vốn'), align: 'right', render: (r: any) => money(r.costMinor) },
          {
            key: 'a',
            header: '',
            render: (r: any) =>
              r.status === 'ordered' && can('supplier_orders.manage') ? (
                <Button
                  data-tour="lens-receive"
                  size="sm"
                  onClick={() => {
                    setRecv(r);
                    setCost(r.costMinor);
                    setRef('');
                    setErr(null);
                  }}
                >
                  {t('Nhận tròng')}
                </Button>
              ) : null,
          },
        ]}
      />
      </div>
      {recv && (
        <Modal
          open
          size="sm"
          onClose={() => setRecv(null)}
          title={t('Nhận tròng {no}', { no: recv.lensOrderNo })}
          footer={<Button onClick={() => void receive()}>{t('Xác nhận đã nhận')}</Button>}
        >
          <div className="space-y-3">
            <Field label={t('Giá vốn thực tế')}>
              <MoneyInput value={cost} onChange={setCost} />
            </Field>
            <Field label={t('Số phiếu giao của NCC')}>
              <Input value={ref} onChange={(e) => setRef(e.target.value)} />
            </Field>
            {err && <Alert kind="error">{err}</Alert>}
          </div>
        </Modal>
      )}
    </div>
  );
}

// ======================================================================================== Nhắc khám lại
export function Rechecks() {
  const qc = useQueryClient();
  const nav = useNavigate();
  const [all, setAll] = useState(false);
  const list = useQuery({ queryKey: ['rechecks', all], queryFn: () => api.get<any>(`/rechecks${all ? '?all=1' : ''}`) });
  const record = async (customerId: string, result: string) => {
    try {
      await api.post('/rechecks/contacts', { customerId, result });
      toast(t('Đã ghi nhận'));
      void qc.invalidateQueries({ queryKey: ['rechecks'] });
    } catch (e) {
      toast(errMsg(e), 'error');
    }
  };
  return (
    <div>
      <PageHeader
        title={t('Nhắc khám lại')}
        actions={
          <Button data-tour="rechecks-export" variant="outline" onClick={() => void download(`/rechecks?format=xlsx${all ? '&all=1' : ''}`, 'nhac-kham-lai.xlsx')}>
            <Download size={16} /> {t('Xuất Excel')}
          </Button>
        }
      />
      <div className="mb-3 flex items-center gap-4">
        <span className="text-sm text-slate-600">{t('Khách có hẹn khám lại đến hạn trong {n} ngày tới hoặc đã quá hạn.', { n: list.data?.leadDays ?? 14 })}</span>
        <Checkbox checked={all} onChange={setAll} label={t('Gồm cả khách đã hẹn / từ chối')} />
      </div>
      <div data-tour="rechecks-list">
      <Table
        rows={list.data?.items ?? []}
        rowKey={(r: any) => r.customerId}
        empty={t('Chưa có khách đến hạn khám lại')}
        columns={[
          {
            key: 'c',
            primary: true,
            header: t('Khách hàng'),
            render: (r: any) => (
              <button className="text-left font-medium text-brand-700 hover:underline" onClick={() => nav(`/eyecare?c=${r.customerId}`)}>
                {r.customerName}
              </button>
            ),
          },
          { key: 'p', header: t('Điện thoại'), render: (r: any) => r.phone ?? '—' },
          { key: 'e', header: t('Lần đo'), render: (r: any) => `${r.examNo} · ${d(r.examAt)}` },
          { key: 'r', header: t('Hẹn khám lại'), render: (r: any) => <Badge color={r.overdue ? 'red' : 'amber'}>{dIso(r.recheckDate)}</Badge> },
          { key: 'l', header: t('Liên hệ gần nhất'), render: (r: any) => (r.lastResult ? `${t(RECHECK_RESULT_LABEL[r.lastResult] ?? r.lastResult)} · ${dt(r.lastContactAt)}` : '—') },
          {
            key: 'a',
            header: '',
            render: (r: any) => (
              <div className="flex flex-wrap gap-1">
                <Button size="sm" variant="outline" onClick={() => void record(r.customerId, 'no_answer')}>
                  {t('Không nghe máy')}
                </Button>
                <Button size="sm" onClick={() => void record(r.customerId, 'booked')}>
                  {t('Đã hẹn khám')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => void record(r.customerId, 'declined')}>
                  {t('Từ chối')}
                </Button>
              </div>
            ),
          },
        ]}
      />
      </div>
    </div>
  );
}
const RECHECK_RESULT_LABEL: Record<string, string> = { called: 'Đã gọi', booked: 'Đã hẹn khám', declined: 'Khách từ chối', no_answer: 'Không nghe máy' };

// ======================================================================================== Lãi đơn kính
export function GlassesProfit() {
  const nav = useNavigate();
  const [from, setFrom] = useState(todayIso().slice(0, 8) + '01');
  const [to, setTo] = useState(todayIso());
  const qs = `from=${from}&to=${to}`;
  const r = useQuery({ queryKey: ['glasses-profit', qs], queryFn: () => api.get<any>(`/reports/glasses-profit?${qs}`) });
  const totals = r.data?.totals;
  const rows = useMemo(() => r.data?.rows ?? [], [r.data]);
  return (
    <div>
      <PageHeader
        title={t('Lãi từng đơn kính')}
        actions={
          <Button data-tour="profit-export" variant="outline" onClick={() => void download(`/reports/glasses-profit?${qs}&format=xlsx`, 'lai-don-kinh.xlsx')}>
            <Download size={16} /> {t('Xuất Excel')}
          </Button>
        }
      />
      <div data-tour="profit-range" className="mb-3 flex flex-wrap items-end gap-2">
        <Field label={t('Từ ngày')}>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label={t('Đến ngày')}>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </div>
      {totals && (
        <div data-tour="profit-stats" className="mb-3 grid gap-3 sm:grid-cols-4">
          <Stat label={t('Đơn đã giao')} value={totals.orders} sub={t('{n} lần làm lại', { n: totals.remakes })} />
          <Stat label={t('Doanh thu')} value={money(totals.revenueMinor)} />
          <Stat label={t('Giá vốn + chi phí')} value={money(totals.costMinor)} />
          <Stat label={t('Lãi')} value={money(totals.profitMinor)} tone={totals.profitMinor < 0 ? 'red' : 'green'} />
        </div>
      )}
      <div data-tour="profit-list">
      <Table
        rows={rows}
        rowKey={(x: any) => x.id}
        onRow={(x: any) => nav(`/glasses/${x.id}`)}
        empty={t('Chưa có đơn giao trong kỳ')}
        columns={[
          { key: 'n', header: t('Mã đơn'), render: (x: any) => <span className="font-mono">{x.orderNo}</span> },
          { key: 'c', primary: true, header: t('Khách hàng'), render: (x: any) => x.customerName },
          { key: 'd', header: t('Ngày giao'), render: (x: any) => dt(x.deliveredAt) },
          { key: 'r', header: t('Doanh thu'), align: 'right', render: (x: any) => money(x.revenueMinor) },
          { key: 'k', header: t('Giá vốn + chi phí'), align: 'right', render: (x: any) => money(x.costMinor) },
          { key: 'p', header: t('Lãi'), align: 'right', render: (x: any) => <b className={x.profitMinor < 0 ? 'text-red-600' : ''}>{money(x.profitMinor)}</b> },
        ]}
      />
      </div>
    </div>
  );
}
