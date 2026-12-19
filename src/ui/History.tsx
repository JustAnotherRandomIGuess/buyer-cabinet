import { formatDateTime } from '../domain/format.ts';
import { TRANSITIONS } from '../domain/machine.ts';
import type { OrderEvent } from '../domain/types.ts';

export function History({ events, createdAt }: { events: OrderEvent[]; createdAt: string }) {
  const rows = [
    { at: createdAt, text: 'Продавец получил вашу заявку', demoDate: true, comment: undefined },
    ...events.map((event) => ({ ...event, text: TRANSITIONS[event.type].log })),
  ].reverse();
  return (
    <section aria-labelledby="history-title">
      <h2 id="history-title" className="text-xl font-semibold">
        История
      </h2>
      <ol className="mt-3 border-t border-line">
        {rows.map((row, index) => (
          <li key={rows.length - index} className="border-b border-line py-2">
            <p>{row.text}</p>
            {row.comment && <p className="text-muted wrap-anywhere">«{row.comment}»</p>}
            <p className="text-sm text-muted">
              {formatDateTime(row.at)}
              {row.demoDate && ' (демо)'}
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-muted">
        В материалах нет дат. Отметка «демо» значит, что дата добавлена для показа.
      </p>
    </section>
  );
}
