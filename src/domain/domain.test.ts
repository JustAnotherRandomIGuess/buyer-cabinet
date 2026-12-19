import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatMoney } from './format.ts';
import {
  availableEvents,
  can,
  execute,
  INITIAL_STATE,
  replay,
  TRANSITIONS,
  TransitionError,
} from './machine.ts';
import { buildLines, calcTotals, currentInvoice } from './pricing.ts';
import { buildSteps } from './statusView.ts';
import type { Catalog, EventType, OrderEvent, OrderState } from './types.ts';

const json = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const catalog: Catalog = { order: json('order.json'), demoOffer: json('demo-offer.json') };

const at = '2026-12-20T10:00:00.000Z';
const ev = (type: EventType, comment?: string): OrderEvent => ({ type, at, comment });
const run = (...types: EventType[]) => replay(types.map((type) => ev(type, 'Нужна замена')));
const totals = (state: OrderState) => calcTotals(buildLines(catalog, state));

const toConfirmed: EventType[] = ['START_MATCHING', 'EXCLUDE_PENDING_ITEM', 'APPROVE'];
const toReported: EventType[] = [...toConfirmed, 'REPORT_PAYMENT'];

describe('суммы', () => {
  it('итог по 9 позициям совпадает с материалами', () => {
    const result = totals(run('START_MATCHING'));
    expect(result).toMatchObject({ total: 13_178_600, priced: 9, pending: 1 });
    expect(result.total).toBe(catalog.order.totalKopecks);
  });

  it('цена × количество совпадает с суммой каждой строки', () => {
    const lines = buildLines(catalog, run('START_MATCHING'));
    expect(lines.map((line) => line.total)).toEqual(
      catalog.order.items.map((item) => item.lineTotalKopecks),
    );
  });

  it('неподобранная позиция не имеет цены, а не стоит ноль', () => {
    expect(buildLines(catalog, run('START_MATCHING'))[9]).toMatchObject({
      status: 'pending',
      unitPrice: null,
      total: null,
    });
  });

  it('до подбора итога и счёта нет', () => {
    expect(totals(INITIAL_STATE).total).toBeNull();
    expect(currentInvoice(catalog, INITIAL_STATE)).toBeNull();
  });

  it('новая позиция меняет итог и редакцию счёта вместе', () => {
    const state = run('START_MATCHING', 'OFFER_PENDING_ITEM');
    expect(totals(state).total).toBe(13_178_600 + 4 * 215_000);
    expect(currentInvoice(catalog, state)).toMatchObject({
      number: 'DEMO-853933/2',
      total: 14_038_600,
      lineCount: 10,
    });
  });

  it('исключённая позиция не меняет итог и исходный счёт', () => {
    const state = run('START_MATCHING', 'EXCLUDE_PENDING_ITEM');
    expect(totals(state)).toMatchObject({ total: 13_178_600, excluded: 1, pending: 0 });
    expect(currentInvoice(catalog, state)?.number).toBe('DEMO-853933');
  });

  it('деньги форматируются по-русски, копейки не теряются', () => {
    expect(formatMoney(13_178_600).replace(/\s/g, ' ')).toBe('131 786 ₽');
    expect(formatMoney(123_456_789_005).replace(/\s/g, ' ')).toBe('1 234 567 890,05 ₽');
  });
});

describe('переходы', () => {
  it('полный путь доходит до получения', () => {
    expect(run(...toReported, 'CONFIRM_PAYMENT', 'SHIP', 'CONFIRM_RECEIPT')).toMatchObject({
      stage: 'completed',
      payment: 'paid',
    });
  });

  it.each<[string, EventType[], EventType]>([
    ['оплатить до подтверждения', ['START_MATCHING'], 'REPORT_PAYMENT'],
    ['подтвердить, пока позиция в подборе', ['START_MATCHING'], 'APPROVE'],
    ['отгрузить без оплаты', toConfirmed, 'SHIP'],
    ['отгрузить, пока оплата не проверена', toReported, 'SHIP'],
    ['отменить после отметки об оплате', toReported, 'CANCEL'],
    ['отметить оплату дважды', toReported, 'REPORT_PAYMENT'],
    ['получить неотгруженное', ['START_MATCHING'], 'CONFIRM_RECEIPT'],
  ])('нельзя %s', (_, path, forbidden) => {
    const state = run(...path);
    expect(can(state, forbidden)).toBe(false);
    expect(() => execute(state, ev(forbidden))).toThrow(TransitionError);
  });

  it('после получения и отмены переходов нет', () => {
    for (const stage of ['completed', 'cancelled'] as const) {
      const state: OrderState = { ...INITIAL_STATE, stage };
      const open = (Object.keys(TRANSITIONS) as EventType[]).filter((type) => can(state, type));
      expect(open).toEqual([]);
    }
  });

  it('ненайденный платёж можно отметить снова', () => {
    const state = run(...toReported, 'REJECT_PAYMENT');
    expect(state).toMatchObject({ payment: 'unpaid', paymentRejected: true });
    expect(availableEvents(state, 'buyer')).toEqual(['REPORT_PAYMENT', 'CANCEL']);
  });

  it('замечание обязательно и снимается после ответа продавца', () => {
    const review = run('START_MATCHING', 'OFFER_PENDING_ITEM');
    expect(() => execute(review, ev('REQUEST_CHANGES', '  '))).toThrow();
    const returned = execute(review, ev('REQUEST_CHANGES', 'Нужна труба SN8'));
    expect(returned).toMatchObject({ stage: 'matching', openComment: 'Нужна труба SN8' });
    const resent = execute(returned, ev('RESEND_OFFER'));
    expect(resent).toMatchObject({ stage: 'review', openComment: null });
  });

  it('после возврата в подбор шаг согласования снова впереди', () => {
    const events = [ev('START_MATCHING'), ev('EXCLUDE_PENDING_ITEM'), ev('RESTORE_PENDING_ITEM')];
    const steps = buildSteps(replay(events), events, at);
    expect(steps.slice(0, 3).map((step) => step.state)).toEqual(['done', 'current', 'upcoming']);
    expect(steps[2]?.at).toBeNull();
  });
});
