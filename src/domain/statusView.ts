import { formatMoney } from './format.ts';
import type { OrderLine, Totals } from './pricing.ts';
import type { EventType, OrderEvent, OrderState, Payment, Stage } from './types.ts';

export const STAGE_LABEL: Record<Stage, string> = {
  received: 'Заявка получена',
  matching: 'Подбираем товары',
  review: 'Ждёт вашего решения',
  confirmed: 'Заказ подтверждён',
  shipped: 'Заказ отгружен',
  completed: 'Заказ получен',
  cancelled: 'Заявка отменена',
};

export const PAYMENT_LABEL: Record<Payment, string> = {
  unpaid: 'Не оплачено',
  reported: 'Проверяем оплату',
  paid: 'Оплачено',
};

export type Tone = 'action' | 'progress' | 'done' | 'stopped';

export function paymentTone(state: OrderState): Tone {
  if (state.payment === 'paid') return 'done';
  if (state.paymentRejected) return 'stopped';
  return state.stage === 'confirmed' && state.payment === 'unpaid' ? 'action' : 'progress';
}

export function stageTone(stage: Stage): Tone {
  if (stage === 'completed') return 'done';
  if (stage === 'cancelled') return 'stopped';
  return stage === 'review' || stage === 'shipped' ? 'action' : 'progress';
}

export interface StatusView {
  title: string;
  text: string;
  /** Что нужно от покупателя сейчас. */
  action: string;
  next: string | null;
}

const NOTHING = 'От вас сейчас ничего не нужно.';

export function describeStatus(state: OrderState, lines: OrderLine[], totals: Totals): StatusView {
  const sum = totals.total === null ? '' : formatMoney(totals.total);
  switch (state.stage) {
    case 'received':
      return {
        title: 'Заявка принята, скоро начнём подбор',
        text: 'Продавец проверит ваш список и подберёт товары у поставщиков.',
        action: NOTHING,
        next: 'Появятся товары, цены, сроки отгрузки и счёт.',
      };
    case 'matching': {
      if (state.openComment !== null) {
        return {
          title: 'Продавец уточняет предложение',
          text: `Ваше замечание: «${state.openComment}»`,
          action: NOTHING,
          next: 'Предложение снова придёт вам на проверку.',
        };
      }
      const missing = lines
        .filter((line) => line.status === 'pending')
        .map((line) => `${line.clientName} (${line.quantity} ${line.unit})`)
        .join(', ');
      return {
        title: `Подобрали ${totals.priced} из ${totals.count} позиций`,
        text: `Ещё ищем: ${missing}. Цены на остальные товары уже есть в списке ниже.`,
        action: 'Можно подождать или продолжить без этой позиции. Платить пока не нужно.',
        next: 'Попросим вас проверить предложение целиком.',
      };
    }
    case 'review':
      return {
        title: 'Проверьте предложение',
        text:
          state.pendingItem === 'excluded'
            ? 'В заказ войдут только подобранные товары. Исключённую позицию ещё можно вернуть в подбор.'
            : 'Все позиции подобраны. Названия у поставщика отличаются от ваших, поэтому сверьте диаметр, длину и класс SN.',
        action: 'Подтвердите заказ или напишите, что изменить.',
        next: 'Состав и сумма зафиксируются, счёт можно будет оплатить.',
      };
    case 'confirmed':
      if (state.payment === 'paid') {
        return {
          title: 'Оплата получена, готовим отгрузку',
          text: 'Срок отгрузки у товаров разный, он указан у каждой позиции ниже.',
          action: NOTHING,
          next: 'Когда заказ отгрузят, статус изменится.',
        };
      }
      if (state.payment === 'reported') {
        return {
          title: 'Проверяем поступление оплаты',
          text: `Вы отметили оплату счёта на ${sum}. Продавец сверяет платёж.`,
          action: NOTHING,
          next: 'После подтверждения оплаты начнётся отгрузка.',
        };
      }
      return {
        title: state.paymentRejected ? 'Платёж не найден' : `Оплатите счёт на ${sum}`,
        text: state.paymentRejected
          ? `Продавец не увидел оплату счёта на ${sum}. Проверьте сумму и номер счёта в платёжке.`
          : 'Состав заказа зафиксирован. Срок отгрузки считается после оплаты.',
        action: state.paymentRejected
          ? 'Проверьте платёж и отметьте оплату ещё раз.'
          : 'Скачайте счёт, оплатите его и отметьте оплату.',
        next: 'Продавец проверит поступление и начнёт отгрузку.',
      };
    case 'shipped':
      return {
        title: 'Заказ отгружен',
        text: 'При получении сверьте товары и количество со списком ниже.',
        action: 'Подтвердите получение, когда заказ будет у вас.',
        next: 'Заявка закроется.',
      };
    case 'completed':
      return {
        title: 'Заказ получен, заявка закрыта',
        text: 'Состав заказа и счёт остаются в кабинете.',
        action: 'Всё готово, действий не требуется.',
        next: null,
      };
    case 'cancelled':
      return {
        title: 'Заявка отменена',
        text: 'Оплачивать счёт не нужно. Список товаров сохранён ниже.',
        action: 'Действий не требуется.',
        next: null,
      };
  }
}

export interface Step {
  stage: Stage;
  label: string;
  state: 'done' | 'current' | 'upcoming';
  at: string | null;
  demoDate: boolean;
}

const STEPS: { stage: Stage; label: string; reachedBy: EventType[] }[] = [
  { stage: 'received', label: 'Получена', reachedBy: [] },
  { stage: 'matching', label: 'Подбор', reachedBy: ['START_MATCHING'] },
  {
    stage: 'review',
    label: 'Согласование',
    reachedBy: ['OFFER_PENDING_ITEM', 'RESEND_OFFER', 'EXCLUDE_PENDING_ITEM'],
  },
  { stage: 'confirmed', label: 'Подтверждён', reachedBy: ['APPROVE'] },
  { stage: 'shipped', label: 'Отгружен', reachedBy: ['SHIP'] },
  { stage: 'completed', label: 'Получен', reachedBy: ['CONFIRM_RECEIPT'] },
];

/** Шаги обработки. У отменённой заявки видно, до какого этапа она дошла. */
export function buildSteps(state: OrderState, events: OrderEvent[], createdAt: string): Step[] {
  const cancelled = state.stage === 'cancelled';
  const lastReached = (types: EventType[]) => events.findLast((event) => types.includes(event.type));
  const current = cancelled
    ? STEPS.findLastIndex((step, index) => index === 0 || lastReached(step.reachedBy))
    : STEPS.findIndex((step) => step.stage === state.stage);

  return STEPS.map((step, index) => {
    const event = lastReached(step.reachedBy);
    const reached = index <= current;
    const finished = index < current || cancelled || state.stage === 'completed';
    return {
      stage: step.stage,
      label: step.label,
      state: !reached ? 'upcoming' : finished ? 'done' : 'current',
      at: !reached ? null : index === 0 ? createdAt : (event?.at ?? null),
      demoDate: index === 0 || Boolean(event?.demoDate),
    };
  });
}
