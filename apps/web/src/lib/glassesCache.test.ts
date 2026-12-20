// SPDX-License-Identifier: GPL-3.0-or-later
import fs from 'node:fs';
import path from 'node:path';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { afterGlassesSaved } from './glassesCache.ts';

describe('afterGlassesSaved: lưu đơn kính xong thì trang chi tiết không hiện dữ liệu cũ', () => {
  it('đánh dấu cần tải lại danh sách, số đếm và chính đơn vừa lưu; đơn khác giữ nguyên', () => {
    const qc = new QueryClient();
    qc.setQueryData(['glasses', 'status=open'], []);
    qc.setQueryData(['glasses-summary'], {});
    qc.setQueryData(['glasses-order', 'A'], { id: 'A', dueAt: 1 });
    qc.setQueryData(['glasses-order', 'B'], { id: 'B', dueAt: 2 });
    afterGlassesSaved(qc, 'A');
    const stale = (k: unknown[]) => qc.getQueryCache().find({ queryKey: k, exact: true })!.state.isInvalidated;
    expect(stale(['glasses', 'status=open'])).toBe(true);
    expect(stale(['glasses-summary'])).toBe(true);
    expect(stale(['glasses-order', 'A'])).toBe(true);
    expect(stale(['glasses-order', 'B'])).toBe(false);
  });

  it('có dữ liệu trả về thì ghi ngay vào bộ đệm của đơn', () => {
    const qc = new QueryClient();
    qc.setQueryData(['glasses-order', 'A'], { id: 'A', dueAt: 1 });
    afterGlassesSaved(qc, 'A', { id: 'A', dueAt: 99 });
    expect(qc.getQueryData<{ dueAt: number }>(['glasses-order', 'A'])!.dueAt).toBe(99);
  });

  it('form lập / sửa đơn kính và trang chi tiết đều dùng hàm này', () => {
    const src = fs.readFileSync(path.join(import.meta.dirname, '../pages/Glasses.tsx'), 'utf8');
    expect(src.match(/afterGlassesSaved\(qc, /g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});
