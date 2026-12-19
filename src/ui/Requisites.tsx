import type { OrderData } from '../domain/types.ts';

export function Requisites({ payer }: { payer: OrderData['payer'] }) {
  const rows = [
    ['Плательщик', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Email', payer.email],
  ];
  return (
    <section aria-labelledby="payer-title">
      <h2 id="payer-title" className="text-xl font-semibold">
        Реквизиты плательщика
      </h2>
      <dl className="mt-3 border-t border-line">
        {rows.map(([name, value]) => (
          <div key={name} className="flex gap-4 border-b border-line py-2">
            <dt className="w-28 shrink-0 text-muted">{name}</dt>
            <dd className="min-w-0 wrap-anywhere">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-sm text-muted">Реквизиты вымышлены для учебного задания.</p>
    </section>
  );
}
