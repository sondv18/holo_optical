// SPDX-License-Identifier: GPL-3.0-or-later
// Lô dự kiến xuất theo FEFO trên từng dòng bán (kính áp tròng, nước ngâm có hạn dùng).
import type { DraftItemDto } from '@optical/shared';
import { qty } from '../../lib/format.ts';
import { t } from '../../lib/i18n.ts';

export function LineLotInfo({ item }: { item: DraftItemDto }) {
  return (
    <>
      {item.lotPreview.map((l) => (
        <span key={l.lotNo} className={l.nearExpiry ? 'font-semibold text-amber-700' : ''} title={t('Lô xuất theo FEFO (hết hạn trước xuất trước)')}>
          {t('Lô {lot} · HSD {d}', { lot: l.lotNo, d: l.expiryDate })} ({qty(l.qtyMilli)})
        </span>
      ))}
    </>
  );
}

/** Tồn còn bán được (hàng theo lô: chỉ lô còn hạn, đang lưu hành). */
export const lineAvailable = (it: DraftItemDto) => (it.trackLots ? it.sellableQtyMilli : it.qtyOnHandMilli);
