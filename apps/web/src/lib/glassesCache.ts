// SPDX-License-Identifier: GPL-3.0-or-later
// Làm mới dữ liệu đơn kính trong bộ nhớ đệm sau khi lưu / đổi trạng thái.
import type { QueryClient } from '@tanstack/react-query';

/**
 * Sau khi tạo, sửa báo giá hoặc đổi trạng thái một đơn kính: làm mới danh sách, số đếm và chính đơn đó.
 * Thiếu khóa `['glasses-order', id]` thì trang chi tiết và form sửa hiện lại dữ liệu cũ (vd. giờ hẹn lấy trước khi sửa).
 */
export function afterGlassesSaved(qc: QueryClient, id: string, data?: unknown): void {
  if (data !== undefined) qc.setQueryData(['glasses-order', id], data);
  void qc.invalidateQueries({ queryKey: ['glasses'] });
  void qc.invalidateQueries({ queryKey: ['glasses-summary'] });
  void qc.invalidateQueries({ queryKey: ['glasses-order', id] });
}
