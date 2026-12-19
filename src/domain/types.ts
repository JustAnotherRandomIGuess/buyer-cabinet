/** Форма order.json из материалов задания. */
export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: 'matched' | 'pending';
}

export interface OrderData {
  number: string;
  currency: string;
  totalKopecks: number;
  payer: { name: string; inn: string; kpp: string; address: string; email: string };
  invoice: { number: string; filename: string };
  items: OrderItem[];
}

/** Демо-предложение по позиции, которую в материалах ещё не подобрали. */
export interface DemoOffer {
  itemId: number;
  supplierName: string;
  supplierSku: string;
  unitPriceKopecks: number;
  shippingEta: string;
  invoice: { number: string; filename: string };
}

export interface Catalog {
  order: OrderData;
  demoOffer: DemoOffer;
}

/** Обработка заявки. Оплата живёт отдельно: это другой процесс. */
export type Stage =
  | 'received'
  | 'matching'
  | 'review'
  | 'confirmed'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export type Payment = 'unpaid' | 'reported' | 'paid';

/** Что решили с позицией, которую не удалось подобрать сразу. */
export type PendingItem = 'searching' | 'offered' | 'excluded';

export type Actor = 'buyer' | 'seller';

export type EventType =
  | 'START_MATCHING'
  | 'OFFER_PENDING_ITEM'
  | 'RESEND_OFFER'
  | 'CONFIRM_PAYMENT'
  | 'REJECT_PAYMENT'
  | 'SHIP'
  | 'EXCLUDE_PENDING_ITEM'
  | 'RESTORE_PENDING_ITEM'
  | 'REQUEST_CHANGES'
  | 'APPROVE'
  | 'REPORT_PAYMENT'
  | 'CONFIRM_RECEIPT'
  | 'CANCEL';

export interface OrderEvent {
  type: EventType;
  at: string;
  comment?: string;
  /** Дата добавлена для показа, а не записана в момент действия. */
  demoDate?: boolean;
}

export interface OrderState {
  stage: Stage;
  payment: Payment;
  pendingItem: PendingItem;
  /** Замечание покупателя, на которое продавец ещё не ответил. */
  openComment: string | null;
  /** Продавец не нашёл отмеченный платёж. */
  paymentRejected: boolean;
}
