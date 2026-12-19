import { execute, replay, TRANSITIONS } from '../domain/machine.ts';
import type { Catalog, EventType, OrderEvent, OrderState } from '../domain/types.ts';
import { PRESETS, type PresetId } from './presets.ts';

export interface Snapshot {
  catalog: Catalog;
  state: OrderState;
  events: OrderEvent[];
  createdAt: string;
  /** Сохранённые данные не прочитались, заявка открыта заново. */
  recovered: boolean;
}

/**
 * Всё, что интерфейс знает о хранилище. Чтобы перейти на сервер,
 * достаточно второй реализации этого интерфейса поверх fetch.
 */
export interface OrderRepository {
  load(): Promise<Snapshot>;
  send(type: EventType, comment?: string): Promise<Snapshot>;
  /** Только для демо-панели. */
  applyPreset(id: PresetId): Promise<Snapshot>;
}

interface StoredLog {
  version: 1;
  createdAt: string;
  events: OrderEvent[];
}

export const STORAGE_KEY = 'buyer-cabinet:order-853933';
const STEP_MS = 3 * 3_600_000;

const isDate = (value: unknown): value is string =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value));

/** Принимает только журнал, который проходит все правила переходов. */
export function parseLog(raw: string): StoredLog | null {
  try {
    const log = JSON.parse(raw) as StoredLog;
    if (log.version !== 1 || !isDate(log.createdAt) || !Array.isArray(log.events)) return null;
    if (!log.events.every((event) => Object.hasOwn(TRANSITIONS, event.type) && isDate(event.at))) {
      return null;
    }
    replay(log.events);
    return log;
  } catch {
    return null;
  }
}

/** Дат в материалах нет, поэтому прошлые события ставим с шагом в три часа до текущего момента. */
export function presetLog(id: PresetId, now: Date): StoredLog {
  const { events } = PRESETS[id];
  const before = (steps: number) => new Date(now.getTime() - steps * STEP_MS).toISOString();
  return {
    version: 1,
    createdAt: before(events.length + 1),
    events: events.map((event, index) => ({
      ...event,
      at: before(events.length - index),
      demoDate: true,
    })),
  };
}

export class LocalOrderRepository implements OrderRepository {
  private memory: string | null = null;
  private readonly fetchCatalog: () => Promise<Catalog>;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;

  constructor(
    fetchCatalog: () => Promise<Catalog>,
    storage: Pick<Storage, 'getItem' | 'setItem'> | null,
  ) {
    this.fetchCatalog = fetchCatalog;
    this.storage = storage;
  }

  async load(): Promise<Snapshot> {
    const catalog = await this.fetchCatalog();
    const raw = this.read();
    const saved = raw === null ? null : parseLog(raw);
    if (saved) return this.snapshot(catalog, saved);
    const fresh = presetLog('matching', new Date());
    this.write(fresh);
    return { ...this.snapshot(catalog, fresh), recovered: raw !== null };
  }

  async send(type: EventType, comment?: string): Promise<Snapshot> {
    // Читаем журнал заново: заявку могли изменить в соседней вкладке.
    const { catalog, state, events, createdAt } = await this.load();
    const event: OrderEvent = { type, at: new Date().toISOString(), ...(comment && { comment }) };
    execute(state, event);
    return this.save(catalog, { version: 1, createdAt, events: [...events, event] });
  }

  async applyPreset(id: PresetId): Promise<Snapshot> {
    return this.save(await this.fetchCatalog(), presetLog(id, new Date()));
  }

  private save(catalog: Catalog, log: StoredLog): Snapshot {
    this.write(log);
    return this.snapshot(catalog, log);
  }

  private snapshot(catalog: Catalog, log: StoredLog): Snapshot {
    const { events, createdAt } = log;
    return { catalog, state: replay(events), events, createdAt, recovered: false };
  }

  // Если браузер запретил localStorage, демо работает в памяти до обновления страницы.
  private read(): string | null {
    try {
      return this.storage?.getItem(STORAGE_KEY) ?? this.memory;
    } catch {
      return this.memory;
    }
  }

  private write(log: StoredLog): void {
    this.memory = JSON.stringify(log);
    try {
      this.storage?.setItem(STORAGE_KEY, this.memory);
    } catch {
      // Значение уже лежит в memory.
    }
  }
}
