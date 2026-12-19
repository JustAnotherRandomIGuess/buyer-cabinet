import type { Actor, EventType, OrderEvent, OrderState } from './types.ts';

export const INITIAL_STATE: OrderState = {
  stage: 'received',
  payment: 'unpaid',
  pendingItem: 'searching',
  openComment: null,
  paymentRejected: false,
};

interface Transition {
  actor: Actor;
  /** Строка для истории заявки. */
  log: string;
  allowed: (s: OrderState) => boolean;
  apply: (s: OrderState, event: OrderEvent) => Partial<OrderState>;
}

/**
 * Все переходы в одном месте. Интерфейс спрашивает здесь, какие кнопки показать,
 * а execute() отклоняет недопустимое действие, даже если кнопку обошли.
 */
export const TRANSITIONS: Record<EventType, Transition> = {
  START_MATCHING: {
    actor: 'seller',
    log: 'Продавец подобрал 9 из 10 позиций и выставил счёт',
    allowed: (s) => s.stage === 'received',
    apply: () => ({ stage: 'matching' }),
  },
  OFFER_PENDING_ITEM: {
    actor: 'seller',
    log: 'Продавец подобрал последнюю позицию и отправил предложение на согласование',
    allowed: (s) => s.stage === 'matching' && s.pendingItem === 'searching',
    apply: () => ({ stage: 'review', pendingItem: 'offered', openComment: null }),
  },
  RESEND_OFFER: {
    actor: 'seller',
    log: 'Продавец ответил на замечание и снова отправил предложение',
    allowed: (s) => s.stage === 'matching' && s.pendingItem !== 'searching',
    apply: () => ({ stage: 'review', openComment: null }),
  },
  EXCLUDE_PENDING_ITEM: {
    actor: 'buyer',
    log: 'Вы продолжили без неподобранной позиции',
    allowed: (s) => s.stage === 'matching' && s.pendingItem === 'searching',
    apply: () => ({ stage: 'review', pendingItem: 'excluded' }),
  },
  RESTORE_PENDING_ITEM: {
    actor: 'buyer',
    log: 'Вы вернули позицию в подбор',
    allowed: (s) => s.stage === 'review' && s.pendingItem === 'excluded',
    apply: () => ({ stage: 'matching', pendingItem: 'searching' }),
  },
  REQUEST_CHANGES: {
    actor: 'buyer',
    log: 'Вы попросили изменить предложение',
    allowed: (s) => s.stage === 'review',
    apply: (_, event) => ({ stage: 'matching', openComment: event.comment ?? '' }),
  },
  APPROVE: {
    actor: 'buyer',
    log: 'Вы подтвердили заказ',
    allowed: (s) => s.stage === 'review',
    apply: () => ({ stage: 'confirmed' }),
  },
  REPORT_PAYMENT: {
    actor: 'buyer',
    log: 'Вы отметили оплату (учебная, деньги не списаны)',
    allowed: (s) => s.stage === 'confirmed' && s.payment === 'unpaid',
    apply: () => ({ payment: 'reported', paymentRejected: false }),
  },
  REJECT_PAYMENT: {
    actor: 'seller',
    log: 'Продавец не нашёл платёж',
    allowed: (s) => s.stage === 'confirmed' && s.payment === 'reported',
    apply: () => ({ payment: 'unpaid', paymentRejected: true }),
  },
  CONFIRM_PAYMENT: {
    actor: 'seller',
    log: 'Продавец подтвердил оплату',
    allowed: (s) => s.stage === 'confirmed' && s.payment === 'reported',
    apply: () => ({ payment: 'paid' }),
  },
  SHIP: {
    actor: 'seller',
    log: 'Продавец отгрузил заказ',
    allowed: (s) => s.stage === 'confirmed' && s.payment === 'paid',
    apply: () => ({ stage: 'shipped' }),
  },
  CONFIRM_RECEIPT: {
    actor: 'buyer',
    log: 'Вы подтвердили получение',
    allowed: (s) => s.stage === 'shipped',
    apply: () => ({ stage: 'completed' }),
  },
  CANCEL: {
    actor: 'buyer',
    log: 'Вы отменили заявку',
    allowed: (s) =>
      ['received', 'matching', 'review', 'confirmed'].includes(s.stage) && s.payment === 'unpaid',
    apply: () => ({ stage: 'cancelled', openComment: null }),
  },
};

export class TransitionError extends Error {
  constructor(type: EventType, state: OrderState) {
    super(`Действие ${type} недоступно: этап ${state.stage}, оплата ${state.payment}`);
    this.name = 'TransitionError';
  }
}

export function can(state: OrderState, type: EventType): boolean {
  return TRANSITIONS[type].allowed(state);
}

export function availableEvents(state: OrderState, actor: Actor): EventType[] {
  return (Object.keys(TRANSITIONS) as EventType[]).filter(
    (type) => TRANSITIONS[type].actor === actor && can(state, type),
  );
}

export function execute(state: OrderState, event: OrderEvent): OrderState {
  if (!can(state, event.type)) throw new TransitionError(event.type, state);
  if (event.type === 'REQUEST_CHANGES' && !event.comment?.trim()) {
    throw new Error('Напишите, что нужно изменить');
  }
  return { ...state, ...TRANSITIONS[event.type].apply(state, event) };
}

/** Состояние не хранится отдельно: оно всегда выводится из журнала событий. */
export function replay(events: OrderEvent[]): OrderState {
  return events.reduce(execute, INITIAL_STATE);
}
