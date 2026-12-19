import { formatAmount, formatMoney } from '../domain/format.ts';
import type { OrderLine, Totals } from '../domain/pricing.ts';
import type { Stage } from '../domain/types.ts';

interface Props {
  lines: OrderLine[];
  totals: Totals;
  stage: Stage;
}

function emptyText(line: OrderLine, stage: Stage) {
  if (line.status === 'excluded') {
    return { title: 'Не входит в заказ', hint: 'Вы продолжили без этой позиции' };
  }
  if (stage === 'cancelled') return { title: 'Не подобрано', hint: 'Подбор остановлен' };
  if (stage === 'received') return { title: 'Ждёт подбора', hint: 'Предложения пока нет' };
  return { title: 'Ищем поставщика', hint: 'Цена и срок появятся после подбора' };
}

function Offer({ line, stage }: { line: OrderLine; stage: Stage }) {
  if (!line.supplierName) {
    const { title, hint } = emptyText(line, stage);
    return (
      <>
        <span className="font-medium text-progress">{title}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </>
    );
  }
  return (
    <>
      <span className="font-medium">{line.supplierName}</span>
      <span className="block text-sm text-muted">
        Артикул {line.supplierSku}
        {line.isDemo && ', демо-цена и демо-товар'}
      </span>
    </>
  );
}

const NO_PRICE = 'Цены пока нет';
const priceText = (line: OrderLine) => (line.status === 'excluded' ? 'Не в заказе' : NO_PRICE);

export function ItemsTable({ lines, totals, stage }: Props) {
  return (
    <section aria-labelledby="items-title">
      <h2 id="items-title" className="text-xl font-semibold">
        Товары
      </h2>
      <p className="mt-1 mb-4 max-w-3xl text-sm text-muted">
        Для каждой позиции показан товар из вашей заявки и предложение поставщика. Ду и DN
        обозначают одно и то же: условный диаметр.
      </p>

      <table className="hidden w-full border-y border-line bg-white text-left lg:table">
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th scope="col" className="w-10 py-2 pl-3 font-normal">№</th>
            <th scope="col" className="w-[23%] px-3 py-2 font-normal">В вашей заявке</th>
            <th scope="col" className="px-3 py-2 font-normal">Предложение поставщика</th>
            <th scope="col" className="px-3 py-2 text-right font-normal">Кол-во</th>
            <th scope="col" className="px-3 py-2 text-right font-normal">Цена, ₽</th>
            <th scope="col" className="px-3 py-2 text-right font-normal">Сумма, ₽</th>
            <th scope="col" className="w-40 py-2 pr-3 pl-3 font-normal">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr
              key={line.id}
              className={`border-b border-line align-top last:border-0 ${line.supplierName ? '' : 'bg-page'}`}
            >
              <td className="py-2.5 pl-3 text-muted">{line.id}</td>
              <td className="px-3 py-2.5 wrap-anywhere">{line.clientName}</td>
              <td className="px-3 py-2.5 wrap-anywhere">
                <Offer line={line} stage={stage} />
              </td>
              <td className="px-3 py-2.5 text-right whitespace-nowrap">
                {line.quantity} {line.unit}
              </td>
              {line.unitPrice !== null && line.total !== null ? (
                <>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">{formatAmount(line.unitPrice)}</td>
                  <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap">
                    {formatAmount(line.total)}
                  </td>
                </>
              ) : (
                <td colSpan={2} className="px-3 py-2.5 text-right text-sm text-muted">
                  {priceText(line)}
                </td>
              )}
              <td className="py-2.5 pr-3 pl-3 text-sm">
                {line.shippingEta ?? (
                  <span className="text-muted">
                    {line.status === 'excluded' ? 'Не отгружается' : 'Срок неизвестен'}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="border-y border-line bg-white lg:hidden">
        {lines.map((line) => (
          <li
            key={line.id}
            className={`border-b border-line px-3 py-4 last:border-0 ${line.supplierName ? '' : 'bg-page'}`}
          >
            <p className="text-sm text-muted">{line.id}. В вашей заявке</p>
            <p className="wrap-anywhere">{line.clientName}</p>
            <p className="mt-2 text-sm text-muted">Предложение поставщика</p>
            <div className="wrap-anywhere">
              <Offer line={line} stage={stage} />
            </div>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
              <span>
                {line.quantity} {line.unit}
                {line.unitPrice !== null && ` × ${formatMoney(line.unitPrice)}`}
              </span>
              {line.total !== null ? (
                <span className="font-semibold">{formatMoney(line.total)}</span>
              ) : (
                <span className="text-sm text-muted">{priceText(line)}</span>
              )}
            </div>
            {line.shippingEta && <p className="mt-1 text-sm text-muted">Отгрузка: {line.shippingEta}</p>}
          </li>
        ))}
      </ul>

      {totals.total !== null && (
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-3">
          <p className="max-w-xl text-sm text-muted">
            {totals.pending > 0 && stage !== 'cancelled'
              ? `Посчитаны ${totals.priced} из ${totals.count} позиций. Когда подберём остальное, итог может вырасти.`
              : 'НДС в учебном счёте отдельно не начисляется.'}
          </p>
          <p className="ml-auto text-lg">
            {totals.pending > 0 && stage !== 'cancelled' ? 'Итог по оценённым: ' : 'Итого: '}
            <strong className="font-semibold whitespace-nowrap">{formatMoney(totals.total)}</strong>
          </p>
        </div>
      )}
    </section>
  );
}
