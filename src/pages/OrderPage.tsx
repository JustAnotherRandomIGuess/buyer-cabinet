import { useEffect } from 'react';
import { formatMoney, positions } from '../domain/format.ts';
import { buildLines, calcTotals, currentInvoice, type Invoice, type Totals } from '../domain/pricing.ts';
import { buildSteps, describeStatus, PAYMENT_LABEL, paymentTone, STAGE_LABEL } from '../domain/statusView.ts';
import type { OrderState } from '../domain/types.ts';
import { BuyerActions } from '../ui/BuyerActions.tsx';
import { DownloadInvoice } from '../ui/DownloadInvoice.tsx';
import { History } from '../ui/History.tsx';
import { ItemsTable } from '../ui/ItemsTable.tsx';
import { Requisites } from '../ui/Requisites.tsx';
import { StatusBadge } from '../ui/StatusBadge.tsx';
import { Steps } from '../ui/Steps.tsx';
import type { PageProps } from './pageProps.ts';

export function OrderPage({ snapshot, send }: PageProps) {
  const { catalog, state, events, createdAt } = snapshot;
  const { order } = catalog;
  const lines = buildLines(catalog, state);
  const totals = calcTotals(lines);
  const invoice = currentInvoice(catalog, state);
  const status = describeStatus(state, lines, totals);

  useEffect(() => {
    document.title = `Заявка № ${order.number} | Кабинет покупателя`;
  }, [order.number]);

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:gap-14">
        <div>
          <h1 className="text-lg text-muted">Заявка № {order.number}</h1>
          <div aria-live="polite">
            <p className="mt-1 text-2xl leading-tight font-semibold text-balance sm:text-[2rem]">{status.title}</p>
            <p className="mt-3 max-w-2xl wrap-anywhere">{status.text}</p>
            <dl className="mt-5 grid max-w-2xl gap-x-4 gap-y-2 sm:grid-cols-[9rem_1fr]">
              <dt className="text-muted">Что от вас</dt>
              <dd className="font-medium">{status.action}</dd>
              {status.next && (
                <>
                  <dt className="text-muted">Что дальше</dt>
                  <dd>{status.next}</dd>
                </>
              )}
            </dl>
          </div>
          <div className="mt-6">
            <BuyerActions state={state} invoice={invoice} send={send} />
          </div>
        </div>
        <Summary state={state} totals={totals} invoice={invoice} tone={status.tone} />
      </div>

      <section aria-label="Этапы обработки заявки" className="mt-8 lg:mt-10">
        <Steps steps={buildSteps(state, events, createdAt)} />
      </section>

      <div className="mt-10">
        <ItemsTable lines={lines} totals={totals} stage={state.stage} />
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <Requisites payer={order.payer} />
        <History events={events} createdAt={createdAt} />
      </div>
    </>
  );
}

interface SummaryProps {
  state: OrderState;
  totals: Totals;
  invoice: Invoice | null;
  tone: ReturnType<typeof describeStatus>['tone'];
}

function Summary({ state, totals, invoice, tone }: SummaryProps) {
  const open = state.stage !== 'cancelled';
  return (
    <aside aria-label="Сумма и оплата" className="border-y border-line py-4 lg:border-y-0 lg:border-l lg:py-0 lg:pl-8">
      <p className="text-muted">{totals.pending > 0 && open ? 'Предварительная сумма' : 'Сумма заказа'}</p>
      {totals.total === null ? (
        <p className="mt-1 text-lg font-medium">Появится после подбора</p>
      ) : (
        <>
          <p className="text-3xl font-semibold whitespace-nowrap">{formatMoney(totals.total)}</p>
          <p className="text-sm text-muted">
            {totals.pending > 0
              ? `За ${totals.priced} из ${totals.count} позиций, итог может измениться`
              : `За ${positions(totals.priced)}`}
          </p>
        </>
      )}
      <dl className="mt-4 grid grid-cols-[6.5rem_1fr] items-baseline gap-y-2">
        <dt className="text-muted">Обработка</dt>
        <dd>
          <StatusBadge tone={tone}>{STAGE_LABEL[state.stage]}</StatusBadge>
        </dd>
        <dt className="text-muted">Оплата</dt>
        <dd>
          <StatusBadge tone={paymentTone(state)}>
            {state.paymentRejected ? 'Платёж не найден' : PAYMENT_LABEL[state.payment]}
          </StatusBadge>
        </dd>
        {invoice && state.payment === 'unpaid' && (
          <>
            <dt className="text-muted">Оплатить до</dt>
            <dd>
              {state.stage === 'confirmed' ? 'В счёте срок не указан' : 'Пока платить не нужно'}
            </dd>
          </>
        )}
      </dl>
      <div className="mt-5 grid">
        {invoice ? (
          <DownloadInvoice invoice={invoice} />
        ) : (
          <p className="text-sm text-muted">
            {open ? 'Счёт появится, когда продавец подберёт товары.' : 'Счёт больше не действует.'}
          </p>
        )}
      </div>
    </aside>
  );
}
