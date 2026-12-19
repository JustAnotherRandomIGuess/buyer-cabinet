import type { OrderEvent } from '../domain/types.ts';

type PresetEvent = Pick<OrderEvent, 'type' | 'comment'>;
interface Preset {
  label: string;
  events: PresetEvent[];
}

const matching: PresetEvent[] = [{ type: 'START_MATCHING' }];
const unpaid: PresetEvent[] = [...matching, { type: 'EXCLUDE_PENDING_ITEM' }, { type: 'APPROVE' }];
const reported: PresetEvent[] = [...unpaid, { type: 'REPORT_PAYMENT' }];
const paid: PresetEvent[] = [...reported, { type: 'CONFIRM_PAYMENT' }];
const shipped: PresetEvent[] = [...paid, { type: 'SHIP' }];

export type PresetId =
  | 'received'
  | 'matching'
  | 'review'
  | 'unpaid'
  | 'rejected'
  | 'paid'
  | 'shipped'
  | 'completed'
  | 'cancelled';

/**
 * Готовые состояния для демо-панели. Это цепочки обычных событий,
 * поэтому показать невозможное состояние нельзя и здесь.
 */
export const PRESETS: Record<PresetId, Preset> = {
  received: { label: 'Получена', events: [] },
  matching: { label: 'Подбор: 9 из 10', events: matching },
  review: { label: 'Согласование', events: [...matching, { type: 'OFFER_PENDING_ITEM' }] },
  unpaid: { label: 'Ждёт оплаты', events: unpaid },
  rejected: { label: 'Платёж не найден', events: [...reported, { type: 'REJECT_PAYMENT' }] },
  paid: { label: 'Оплачен', events: paid },
  shipped: { label: 'Отгружен', events: shipped },
  completed: { label: 'Получен', events: [...shipped, { type: 'CONFIRM_RECEIPT' }] },
  cancelled: { label: 'Отменена', events: [...matching, { type: 'CANCEL' }] },
};
