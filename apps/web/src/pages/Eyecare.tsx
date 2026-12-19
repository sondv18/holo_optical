// SPDX-License-Identifier: GPL-3.0-or-later
// Hồ sơ khách + kết quả đo mắt theo từng lần (có lịch sử), đơn kính của khách, lập đơn kính từ lần đo.
// Phần mềm chỉ ghi nhận thông số do người có chuyên môn cung cấp; không chẩn đoán, không đề xuất độ kính.
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router';
import { Eye, Glasses, Plus, Search, UserPlus } from 'lucide-react';
import { formatPd, GLASSES_STATUS_LABEL, parsePd, parsePower, type GlassesStatus } from '@optical/shared';
import { api, errMsg, newIdemKey } from '../lib/api.ts';
import { d, dIso, dt, money } from '../lib/format.ts';
import { pw, STATUS_COLOR } from '../lib/optical.ts';
import { toast, useApp } from '../lib/store.ts';
import { t } from '../lib/i18n.ts';
import { Alert, Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Table, Textarea } from '../components/ui.tsx';

interface Customer {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  birthYear: number | null;
  note: string | null;
}

export default function Eyecare() {
  const [params, setParams] = useSearchParams();
  const selected = params.get('c');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const list = useQuery({ queryKey: ['customers', q], queryFn: () => api.get<{ items: Customer[] }>(`/customers?q=${encodeURIComponent(q)}&limit=100`) });
  const pick = (id: string) => setParams({ c: id });
  return (
    <div>
      <PageHeader
        title={t('Khách hàng & đo mắt')}
        actions={
          <Button data-tour="eyecare-add" onClick={() => setAdding(true)}>
            <UserPlus size={16} /> {t('Thêm khách')}
          </Button>
        }
      />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className={`min-w-0 ${selected ? 'hidden lg:block' : ''}`}>
          <div className="relative mb-2">
            <Search size={16} className="absolute left-2.5 top-2.5 text-slate-400" />
            <Input className="pl-8" placeholder={t('Tên, số điện thoại, mã khách…')} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div data-tour="eyecare-list" className="max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-white">
            {(list.data?.items ?? []).map((c) => (
              <button key={c.id} onClick={() => pick(c.id)} className={`block w-full border-b border-slate-100 px-3 py-2 text-left text-sm hover:bg-slate-50 ${selected === c.id ? 'bg-brand-50' : ''}`}>
                <div className="font-medium">{c.name}</div>
                <div className="text-xs text-slate-500">{[c.code, c.phone].filter(Boolean).join(' · ')}</div>
              </button>
            ))}
            {list.data && !list.data.items.length && <div className="p-6 text-center text-sm text-slate-400">{t('Không tìm thấy khách')}</div>}
          </div>
        </div>
        <div className="min-w-0">
          {selected && (
            <button type="button" onClick={() => setParams({})} className="mb-2 text-sm font-medium text-brand-700 lg:hidden">
              ← {t('Danh sách khách')}
            </button>
          )}
          {selected ? <Profile id={selected} /> : <Alert>{t('Chọn một khách bên trái để xem hồ sơ, lịch sử đo mắt và đơn kính.')}</Alert>}</div>
      </div>
      {adding && <CustomerForm onClose={() => setAdding(false)} onSaved={(id) => pick(id)} />}
    </div>
  );
}

function CustomerForm({ onClose, onSaved }: { onClose: () => void; onSaved: (id: string) => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ name: '', phone: '', birthYear: '', address: '', note: '' });
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await api.post<{ id: string }>('/customers', {
        name: f.name,
        phone: f.phone.trim() || null,
        birthYear: f.birthYear.trim() ? Number(f.birthYear) : null,
        address: f.address.trim() || null,
        note: f.note.trim() || null,
        active: true,
      });
      void qc.invalidateQueries({ queryKey: ['customers'] });
      toast(t('Đã thêm khách'));
      onSaved(r.id);
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={t('Thêm khách')}
      footer={
        <Button onClick={() => void save()} loading={busy} disabled={!f.name.trim()}>
          {t('Lưu')}
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t('Họ tên *')}>
          <Input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label={t('Điện thoại')}>
          <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
        </Field>
        <Field label={t('Năm sinh')}>
          <Input inputMode="numeric" maxLength={4} value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value.replace(/\D/g, '') })} />
        </Field>
        <Field label={t('Địa chỉ')}>
          <Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} />
        </Field>
        <Field label={t('Ghi chú')} className="sm:col-span-2">
          <Textarea value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
        </Field>
      </div>
      {err && (
        <div className="mt-3">
          <Alert kind="error">{err}</Alert>
        </div>
      )}
    </Modal>
  );
}

export function RxTable({ od, os, pdX10 }: { od: any; os: any; pdX10?: number | null }) {
  return (
    <table className="w-full text-sm tabular">
      <thead className="text-xs text-slate-500">
        <tr>
          <th className="text-left font-medium"></th>
          <th className="font-medium">SPH</th>
          <th className="font-medium">CYL</th>
          <th className="font-medium">AXIS</th>
          <th className="font-medium">ADD</th>
          {'va' in (od ?? {}) && <th className="font-medium">{t('Thị lực')}</th>}
        </tr>
      </thead>
      <tbody className="text-center">
        {(['od', 'os'] as const).map((e) => {
          const x = e === 'od' ? od : os;
          return (
            <tr key={e} className="border-t border-slate-100">
              <td className="py-1 text-left font-medium">{e === 'od' ? t('Mắt phải (OD)') : t('Mắt trái (OS)')}</td>
              <td>{pw(x.sph)}</td>
              <td>{pw(x.cyl)}</td>
              <td>{x.axis ?? '—'}</td>
              <td>{pw(x.add)}</td>
              {'va' in x && <td>{x.va || '—'}</td>}
            </tr>
          );
        })}
      </tbody>
      {pdX10 !== undefined && (
        <tfoot>
          <tr className="border-t border-slate-100">
            <td className="py-1 text-left font-medium">PD</td>
            <td colSpan={5} className="text-left">
              {pdX10 ? `${formatPd(pdX10)} mm` : '—'}
            </td>
          </tr>
        </tfoot>
      )}
    </table>
  );
}

function Profile({ id }: { id: string }) {
  const can = useApp((s) => s.can);
  const nav = useNavigate();
  const prof = useQuery({ queryKey: ['profile', id], queryFn: () => api.get<any>(`/customers/${id}/profile`) });
  const [examOpen, setExamOpen] = useState<null | { supersedes?: any }>(null);
  const [voidId, setVoidId] = useState<string | null>(null);
  if (!prof.data) return null;
  const { customer, exams, orders, contacts } = prof.data;
  const latest = exams.find((e: any) => e.status === 'valid');
  return (
    <div data-tour="eyecare-profile" className="space-y-4">
      <Card
        title={
          <span>
            {customer.name} <span className="text-sm font-normal text-slate-500">{[customer.code, customer.phone, customer.birthYear ? t('sinh {y}', { y: customer.birthYear }) : null].filter(Boolean).join(' · ')}</span>
          </span>
        }
        actions={
          <div className="flex gap-2">
            {can('exams.write') && (
              <Button data-tour="eyecare-exam" size="sm" variant="outline" onClick={() => setExamOpen({})}>
                <Eye size={16} /> {t('Ghi kết quả đo')}
              </Button>
            )}
            {can('glasses.create') && (
              <Button size="sm" onClick={() => nav(`/glasses/new?customer=${id}${latest ? `&exam=${latest.id}` : ''}`)}>
                <Glasses size={16} /> {t('Lập đơn kính')}
              </Button>
            )}
          </div>
        }
      >
        {customer.note && <div className="mb-2 text-sm text-slate-600">{customer.note}</div>}
        {latest ? (
          <div>
            <div className="mb-1 text-xs text-slate-500">
              {t('Lần đo gần nhất {no} · {at} · người đo {who}', { no: latest.examNo, at: d(latest.examAt), who: latest.examinerName })} · {t('Hẹn khám lại {d}', { d: dIso(latest.recheckDate) })}
            </div>
            <RxTable od={latest.od} os={latest.os} pdX10={latest.pdX10} />
          </div>
        ) : (
          <div className="text-sm text-slate-500">{t('Chưa có kết quả đo')}</div>
        )}
      </Card>

      <div data-tour="eyecare-history">
      <Card title={t('Lịch sử đo mắt')}>
        <div className="space-y-3">
          {exams.map((e: any) => (
            <div key={e.id} className={`rounded-lg border p-3 ${e.status === 'voided' ? 'border-red-200 bg-red-50/40 opacity-70' : 'border-slate-200'}`}>
              <div className="mb-1 flex flex-wrap items-center gap-2 text-sm">
                <b className="font-mono">{e.examNo}</b>
                <span>{dt(e.examAt)}</span>
                <Badge color={e.source === 'in_store' ? 'blue' : 'slate'}>{e.source === 'in_store' ? t('Đo tại cửa hàng') : t('Đơn kính nơi khác')}</Badge>
                <span className="text-slate-500">{t('Người đo')}: {e.examinerName}</span>
                {e.status === 'voided' && <Badge color="red">{t('Đã hủy: {r}', { r: e.voidReason ?? '' })}</Badge>}
                {e.status === 'valid' && can('exams.write') && (
                  <span className="ml-auto flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setExamOpen({ supersedes: e })}>
                      {t('Đính chính')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setVoidId(e.id)}>
                      {t('Hủy bản đo')}
                    </Button>
                  </span>
                )}
              </div>
              <RxTable od={e.od} os={e.os} pdX10={e.pdX10} />
              {e.note && <div className="mt-1 text-xs text-slate-500">{e.note}</div>}
            </div>
          ))}
          {!exams.length && <div className="text-sm text-slate-400">{t('Chưa có dữ liệu')}</div>}
        </div>
      </Card>
      </div>

      <Card title={t('Đơn kính')}>
        <Table
          rows={orders}
          rowKey={(r: any) => r.id}
          onRow={(r: any) => nav(`/glasses/${r.id}`)}
          empty={t('Chưa có đơn kính')}
          columns={[
            { key: 'n', header: t('Mã đơn'), render: (r: any) => <span className="font-mono">{r.orderNo}</span> },
            { key: 'd', header: t('Ngày lập'), render: (r: any) => d(r.createdAt) },
            { key: 's', header: t('Gọng + tròng'), render: (r: any) => <span className="text-xs">{r.summary}</span> },
            { key: 'st', header: t('Trạng thái'), render: (r: any) => <Badge color={STATUS_COLOR[r.status as GlassesStatus]}>{t(GLASSES_STATUS_LABEL[r.status as GlassesStatus])}</Badge> },
            { key: 't', header: t('Tổng'), align: 'right', render: (r: any) => money(r.totalMinor) },
          ]}
        />
      </Card>

      {contacts.length > 0 && (
        <Card title={t('Liên hệ nhắc khám lại')}>
          <ul className="space-y-1 text-sm">
            {contacts.map((c: any, i: number) => (
              <li key={i}>
                {dt(c.at)} · {t(RECHECK_RESULT[c.result] ?? c.result)} · {c.by}
                {c.note ? ` · ${c.note}` : ''}
              </li>
            ))}
          </ul>
        </Card>
      )}
      {examOpen && <ExamForm customerId={id} supersedes={examOpen.supersedes} onClose={() => setExamOpen(null)} />}
      {voidId && <VoidExam id={voidId} customerId={id} onClose={() => setVoidId(null)} />}
    </div>
  );
}

export const RECHECK_RESULT: Record<string, string> = { called: 'Đã gọi', booked: 'Đã hẹn khám', declined: 'Khách từ chối', no_answer: 'Không nghe máy' };

type EyeForm = { sph: string; cyl: string; axis: string; add: string; va: string };
const emptyEye: EyeForm = { sph: '', cyl: '', axis: '', add: '', va: '' };
const fromEye = (e: any): EyeForm => ({ sph: pwIn(e.sph), cyl: pwIn(e.cyl), axis: e.axis === null ? '' : String(e.axis), add: pwIn(e.add), va: e.va ?? '' });
const pwIn = (v: number | null) => (v === null || v === undefined ? '' : (v / 100).toFixed(2));

function ExamForm({ customerId, supersedes, onClose }: { customerId: string; supersedes?: any; onClose: () => void }) {
  const qc = useQueryClient();
  const me = useApp((s) => s.me);
  const [source, setSource] = useState<'in_store' | 'external'>(supersedes?.source ?? 'in_store');
  const [examiner, setExaminer] = useState(supersedes?.examinerName ?? me?.user.fullName ?? '');
  const [od, setOd] = useState<EyeForm>(supersedes ? fromEye(supersedes.od) : emptyEye);
  const [os, setOs] = useState<EyeForm>(supersedes ? fromEye(supersedes.os) : emptyEye);
  const [pd, setPd] = useState(supersedes?.pdX10 ? formatPd(supersedes.pdX10) : '');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [key] = useState(newIdemKey);

  const conv = (e: EyeForm, label: string) => {
    const out: Record<string, number | string | null> = { va: e.va.trim() || null };
    for (const k of ['sph', 'cyl', 'add'] as const) {
      const v = e[k].trim();
      if (!v) out[k] = null;
      else {
        const p = parsePower(v);
        if (p === null) throw new Error(t('{eye}: {f} phải là số theo bước 0,25 (VD: -2.25)', { eye: label, f: k.toUpperCase() }));
        out[k] = p;
      }
    }
    out.axis = e.axis.trim() ? Number(e.axis) : null;
    return out;
  };
  const save = async () => {
    setErr(null);
    try {
      const body = {
        customerId,
        source,
        examinerName: examiner,
        od: conv(od, t('Mắt phải (OD)')),
        os: conv(os, t('Mắt trái (OS)')),
        pdX10: pd.trim() ? (parsePd(pd) ?? -1) : null,
        note: note.trim() || null,
        supersedesId: supersedes?.id ?? null,
        supersedeReason: supersedes ? reason : null,
      };
      if (body.pdX10 === -1) throw new Error(t('PD nhập dạng 63 hoặc 63.5'));
      setBusy(true);
      await api.post('/exams', body, { headers: { 'Idempotency-Key': key } });
      toast(t('Đã lưu kết quả đo'));
      void qc.invalidateQueries({ queryKey: ['profile', customerId] });
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };
  const eyeRow = (label: string, v: EyeForm, set: (v: EyeForm) => void) => (
    <tr>
      <td className="pr-2 text-sm font-medium">{label}</td>
      {(['sph', 'cyl', 'axis', 'add', 'va'] as const).map((k) => (
        <td key={k} className="p-1">
          <Input value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} inputMode={k === 'va' ? 'text' : 'decimal'} placeholder={k === 'va' ? '10/10' : ''} />
        </td>
      ))}
    </tr>
  );
  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={supersedes ? t('Đính chính kết quả đo {no}', { no: supersedes.examNo }) : t('Ghi kết quả đo mắt')}
      footer={
        <Button onClick={() => void save()} loading={busy} disabled={!examiner.trim() || (!!supersedes && reason.trim().length < 3)}>
          {t('Lưu kết quả đo')}
        </Button>
      }
    >
      <div className="space-y-3">
        <Alert kind="warn">{t('Chỉ ghi lại thông số do người có chuyên môn đo hoặc khách mang đến. Phần mềm không chẩn đoán và không thay thế khám mắt.')}</Alert>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('Nguồn thông số')}>
            <Select value={source} onChange={(e) => setSource(e.target.value as 'in_store' | 'external')}>
              <option value="in_store">{t('Đo tại cửa hàng')}</option>
              <option value="external">{t('Đơn kính nơi khác')}</option>
            </Select>
          </Field>
          <Field label={source === 'in_store' ? t('Người đo *') : t('Cơ sở / người kê đơn *')}>
            <Input value={examiner} onChange={(e) => setExaminer(e.target.value)} />
          </Field>
        </div>
        <table className="w-full">
          <thead className="text-xs text-slate-500">
            <tr>
              <th></th>
              <th className="font-medium">SPH</th>
              <th className="font-medium">CYL</th>
              <th className="font-medium">AXIS</th>
              <th className="font-medium">ADD</th>
              <th className="font-medium">{t('Thị lực')}</th>
            </tr>
          </thead>
          <tbody>
            {eyeRow(t('Mắt phải (OD)'), od, setOd)}
            {eyeRow(t('Mắt trái (OS)'), os, setOs)}
          </tbody>
        </table>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t('Khoảng cách đồng tử PD (mm)')}>
            <Input value={pd} onChange={(e) => setPd(e.target.value)} inputMode="decimal" placeholder="63" />
          </Field>
          <Field label={t('Ghi chú')}>
            <Input value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>
        {supersedes && (
          <Field label={t('Lý do đính chính *')} hint={t('Bản đo cũ sẽ chuyển sang đã hủy và vẫn giữ trong lịch sử.')}>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} />
          </Field>
        )}
        {err && <Alert kind="error">{err}</Alert>}
      </div>
    </Modal>
  );
}

function VoidExam({ id, customerId, onClose }: { id: string; customerId: string; onClose: () => void }) {
  const qc = useQueryClient();
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const go = async () => {
    try {
      await api.post(`/exams/${id}/void`, { reason });
      void qc.invalidateQueries({ queryKey: ['profile', customerId] });
      onClose();
    } catch (e) {
      setErr(errMsg(e));
    }
  };
  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title={t('Hủy bản đo')}
      footer={
        <Button variant="danger" disabled={reason.trim().length < 3} onClick={() => void go()}>
          {t('Hủy bản đo')}
        </Button>
      }
    >
      <Field label={t('Lý do *')}>
        <Input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      {err && <Alert kind="error">{err}</Alert>}
    </Modal>
  );
}

export function NewOrderButton() {
  const nav = useNavigate();
  return (
    <Button onClick={() => nav('/glasses/new')}>
      <Plus size={16} /> {t('Lập đơn kính')}
    </Button>
  );
}
