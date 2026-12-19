import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { formatMoney, positions } from '../domain/format.ts';
import { currentInvoice } from '../domain/pricing.ts';
import { PAYMENT_LABEL, paymentTone } from '../domain/statusView.ts';
import type { OrderState } from '../domain/types.ts';
import { BuyerActions } from '../ui/BuyerActions.tsx';
import { buttonClass } from '../ui/Button.tsx';
import { DownloadInvoice } from '../ui/DownloadInvoice.tsx';
import { Requisites } from '../ui/Requisites.tsx';
import { StatusBadge } from '../ui/StatusBadge.tsx';
import { ORDER_PATH } from '../routes.ts';
import type { PageProps } from './pageProps.ts';

function paymentHint(state: OrderState): string {
  if (state.payment === 'paid') return 'Продавец подтвердил поступление денег.';
  if (state.payment === 'reported') return 'Вы отметили оплату. Продавец проверяет поступление.';
  if (state.paymentRejected) return 'Продавец не нашёл платёж. Проверьте его и отметьте оплату ещё раз.';
  if (state.stage === 'confirmed') return 'Заказ подтверждён, счёт можно оплачивать.';
  if (state.stage === 'matching') return 'Пока не платите: состав заказа ещё не согласован.';
  return 'Сначала подтвердите заказ на странице заявки, потом оплачивайте.';
}

export function InvoicePage({ snapshot, send }: PageProps) {
  const { catalog, state } = snapshot;
  const invoice = currentInvoice(catalog, state);

  useEffect(() => {
    document.title = 'Счёт и оплата | Кабинет покупателя';
  }, []);

  if (!invoice) {
    const cancelled = state.stage === 'cancelled';
    return (
      <section className="max-w-xl">
        <h1 className="text-2xl font-semibold sm:text-[2rem]">
          {cancelled ? 'Счёт больше не действует' : 'Счёта пока нет'}
        </h1>
        <p className="mt-3 mb-6">
          {cancelled
            ? 'Вы отменили заявку, оплачивать счёт не нужно.'
            : 'Он появится здесь, когда продавец подберёт товары и назовёт цены.'}
        </p>
        <Link to={ORDER_PATH} className={buttonClass('primary')}>
          Вернуться к заявке
        </Link>
      </section>
    );
  }

  const missing = catalog.order.items.length - invoice.lineCount;
  const rows: [string, ReactNode][] = [
    ['Сумма', <strong className="text-2xl font-semibold">{formatMoney(invoice.total)}</strong>],
    [
      'Оплата',
      <StatusBadge tone={paymentTone(state)}>
        {state.paymentRejected ? 'Платёж не найден' : PAYMENT_LABEL[state.payment]}
      </StatusBadge>,
    ],
    ['Срок оплаты', 'В счёте не указан'],
    ['Состав', `${positions(invoice.lineCount)}${missing ? '. Позиция 10 в счёт не включена' : ''}`],
    ['НДС', 'Отдельно не начисляется'],
    ['Поставщик', 'ООО Учебный поставщик'],
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
      <section>
        <p className="text-lg text-muted">Заявка № {catalog.order.number}</p>
        <h1 className="mt-1 text-2xl font-semibold sm:text-[2rem]">Счёт {invoice.number}</h1>
        <p aria-live="polite" className="mt-3 font-medium">
          {paymentHint(state)}
        </p>
        <dl className="mt-5 border-t border-line">
          {rows.map(([name, value]) => (
            <div key={name} className="flex items-baseline gap-4 border-b border-line py-2">
              <dt className="w-28 shrink-0 text-muted">{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {invoice.isDemo && (
          <p className="mt-3 text-sm text-muted">
            Вторая редакция счёта сделана для демо: в материалах нет цены на позицию 10.
          </p>
        )}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <BuyerActions state={state} invoice={invoice} send={send} only={['REPORT_PAYMENT']} />
          <DownloadInvoice invoice={invoice} />
        </div>
        <p className="mt-4 text-sm text-muted">Счёт учебный, платить по нему нельзя.</p>
      </section>
      <Requisites payer={catalog.order.payer} />
    </div>
  );
}
