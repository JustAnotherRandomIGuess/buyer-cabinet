import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Catalog } from '../domain/types.ts';
import { PRESETS, type PresetId } from './presets.ts';
import { LocalOrderRepository, STORAGE_KEY } from './repository.ts';

const json = (name: string) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const catalog: Catalog = { order: json('order.json'), demoOffer: json('demo-offer.json') };

let data: Map<string, string>;
const open = () =>
  new LocalOrderRepository(() => Promise.resolve(catalog), {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
  });
const stored = (event: string) =>
  `{"version":1,"createdAt":"2026-12-20","events":[{"type":"${event}","at":"2026-12-20"}]}`;

beforeEach(() => {
  data = new Map();
});

describe('хранилище', () => {
  it('первый запуск показывает состояние из материалов', async () => {
    const { state, recovered } = await open().load();
    expect(state).toMatchObject({ stage: 'matching', payment: 'unpaid', pendingItem: 'searching' });
    expect(recovered).toBe(false);
  });

  it('действия остаются после обновления страницы', async () => {
    const first = open();
    await first.send('EXCLUDE_PENDING_ITEM');
    await first.send('APPROVE');
    const { state, events } = await open().load();
    expect(state.stage).toBe('confirmed');
    expect(events).toHaveLength(3);
  });

  it('недопустимое действие ничего не записывает', async () => {
    const repo = open();
    await repo.load();
    const before = data.get(STORAGE_KEY);
    await expect(repo.send('SHIP')).rejects.toThrow('недоступно');
    expect(data.get(STORAGE_KEY)).toBe(before);
  });

  it('вторая вкладка не может отправить устаревшее действие', async () => {
    const [a, b] = [open(), open()];
    await a.load();
    await b.load();
    await a.send('CANCEL');
    await expect(b.send('EXCLUDE_PENDING_ITEM')).rejects.toThrow('недоступно');
  });

  it.each([
    ['битый JSON', '{oops'],
    ['чужая версия', '{"version":9,"createdAt":"2026-12-20","events":[]}'],
    ['неизвестное событие', stored('HACK')],
    ['невозможный порядок', stored('SHIP')],
  ])('%s: заявка открывается заново', async (_, raw) => {
    data.set(STORAGE_KEY, raw);
    const { state, recovered } = await open().load();
    expect(recovered).toBe(true);
    expect(state.stage).toBe('matching');
    expect((await open().load()).recovered).toBe(false);
  });

  it('без localStorage работает в памяти', async () => {
    const repo = new LocalOrderRepository(() => Promise.resolve(catalog), null);
    await repo.send('CANCEL');
    expect((await repo.load()).state.stage).toBe('cancelled');
  });

  it('каждое готовое состояние проходит правила переходов', async () => {
    for (const id of Object.keys(PRESETS) as PresetId[]) {
      const { events, createdAt } = await open().applyPreset(id);
      const dates = [createdAt, ...events.map((event) => event.at)];
      expect(dates).toEqual([...dates].sort());
    }
  });
});
