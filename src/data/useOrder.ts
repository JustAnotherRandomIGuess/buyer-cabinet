import { useCallback, useEffect, useState } from 'react';
import type { EventType } from '../domain/types.ts';
import { fetchCatalog } from './catalog.ts';
import type { PresetId } from './presets.ts';
import { LocalOrderRepository, STORAGE_KEY, type OrderRepository, type Snapshot } from './repository.ts';

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const repository: OrderRepository = new LocalOrderRepository(fetchCatalog, browserStorage());

export type SendEvent = (type: EventType, comment?: string) => Promise<void>;

export interface OrderStore {
  snapshot: Snapshot | null;
  loadFailed: boolean;
  /** Сообщение о действии, которое не удалось выполнить. */
  actionError: string | null;
  reload: () => Promise<void>;
  send: SendEvent;
  applyPreset: (id: PresetId) => Promise<void>;
  simulateLoadError: () => void;
}

export function useOrder(): OrderStore {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoadFailed(false);
    try {
      setSnapshot(await repository.load());
    } catch {
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    void reload();
    // Событие storage приходит, когда заявку изменили в другой вкладке.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) void reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [reload]);

  const update = useCallback(
    async (change: () => Promise<Snapshot>) => {
      setActionError(null);
      try {
        setSnapshot(await change());
        setLoadFailed(false);
      } catch {
        await reload();
        setActionError('Действие не выполнено: заявка уже изменилась. Показываем её текущее состояние.');
      }
    },
    [reload],
  );

  return {
    snapshot,
    loadFailed,
    actionError,
    reload,
    send: useCallback((type, comment) => update(() => repository.send(type, comment)), [update]),
    applyPreset: useCallback((id) => update(() => repository.applyPreset(id)), [update]),
    simulateLoadError: useCallback(() => setLoadFailed(true), []),
  };
}
