import { useState } from 'react';
import { PRESETS, type PresetId } from '../data/presets.ts';
import type { OrderStore } from '../data/useOrder.ts';
import { availableEvents } from '../domain/machine.ts';
import type { EventType } from '../domain/types.ts';

const SELLER_LABELS: Partial<Record<EventType, string>> = {
  START_MATCHING: 'Подобрать 9 позиций',
  OFFER_PENDING_ITEM: 'Подобрать позицию 10',
  RESEND_OFFER: 'Ответить на замечание',
  CONFIRM_PAYMENT: 'Подтвердить оплату',
  REJECT_PAYMENT: 'Платёж не найден',
  SHIP: 'Отгрузить заказ',
};

const button =
  'min-h-11 rounded-md border border-[#7d8a9c] px-3 py-1.5 text-sm hover:bg-[#33404f] focus-visible:outline-white';

/** Инструмент проверяющего. Намеренно не похож на интерфейс покупателя. */
export function DemoPanel({ store }: { store: OrderStore }) {
  const [open, setOpen] = useState(false);
  const { snapshot, send, applyPreset, simulateLoadError } = store;
  const actions = snapshot ? availableEvents(snapshot.state, 'seller') : [];
  const closed = snapshot && ['completed', 'cancelled'].includes(snapshot.state.stage);

  return (
    <section
      aria-label="Демо-режим"
      className="sticky bottom-0 z-20 mt-8 border-t-2 border-dashed border-[#7d8a9c] bg-ink text-white"
    >
      <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="mr-auto text-sm">
            <strong className="font-semibold">Демо-режим.</strong>{' '}
            {actions.length
              ? 'Сделать шаг за продавца:'
              : closed
                ? 'Сценарий завершён.'
                : 'Сейчас ход покупателя.'}
          </p>
          {actions.map((type) => (
            <button key={type} type="button" className={`${button} bg-[#33404f]`} onClick={() => void send(type)}>
              {SELLER_LABELS[type]}
            </button>
          ))}
          <button
            type="button"
            className={button}
            aria-expanded={open}
            aria-controls="demo-states"
            onClick={() => setOpen(!open)}
          >
            {open ? 'Свернуть' : 'Все состояния'}
          </button>
        </div>
        <div id="demo-states" hidden={!open} className="mt-3 max-h-[45vh] overflow-y-auto border-t border-[#4a5868] pt-3 pb-1">
          <p className="mb-2 text-sm">Открыть заявку сразу в нужном состоянии:</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PRESETS) as PresetId[]).map((id) => (
              <button key={id} type="button" className={button} onClick={() => void applyPreset(id)}>
                {PRESETS[id].label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 border-t border-[#4a5868] pt-3">
            <button type="button" className={button} onClick={simulateLoadError}>
              Показать ошибку загрузки
            </button>
            <button type="button" className={button} onClick={() => void applyPreset('matching')}>
              Сбросить данные
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
