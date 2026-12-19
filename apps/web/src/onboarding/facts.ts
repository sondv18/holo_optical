// SPDX-License-Identifier: GPL-3.0-or-later
// Dữ kiện cho checklist người mới, đọc từ API có sẵn (chỉ GET, không sửa server).
// Mỗi dữ kiện đọc riêng: lỗi/thiếu quyền => undefined (coi như chưa biết, việc đó chưa đánh dấu).
import { apiGet } from './adapter.ts';
import type { Facts, Viewer } from './types.ts';

async function safe<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

export async function loadFacts(v: Viewer): Promise<Facts> {
  const has = (p: string) => v.permissions.includes(p);
  const [settings, products, receipts, glasses] = await Promise.all([
    safe(() => apiGet<{ phone?: string | null; address?: string | null }>('/settings')),
    has('products.read') ? safe(() => apiGet<{ total: number }>('/products?active=all&limit=1')) : undefined,
    has('inventory.read') ? safe(() => apiGet<unknown[]>('/inventory/receipts?status=confirmed&limit=1')) : undefined,
    has('exams.read') ? safe(() => apiGet<unknown[]>('/glasses')) : undefined,
  ]);
  return {
    storeInfo: settings ? !!(settings.phone?.trim() || settings.address?.trim()) : undefined,
    hasProduct: products ? products.total > 0 : undefined,
    hasReceipt: Array.isArray(receipts) ? receipts.length > 0 : undefined,
    hasGlasses: Array.isArray(glasses) ? glasses.length > 0 : undefined,
  };
}
