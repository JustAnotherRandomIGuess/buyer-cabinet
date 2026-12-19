import { Link, useLocation } from 'react-router';
import { INVOICE_PATH, ORDER_PATH } from '../routes.ts';

const TABS = [
  { to: ORDER_PATH, label: 'Заявка' },
  { to: INVOICE_PATH, label: 'Счёт и оплата' },
];

export function Header({ payer }: { payer?: string }) {
  // GitHub Pages добавляет к прямым ссылкам косую черту, NavLink с ней вкладку не узнаёт.
  const current = useLocation().pathname.replace(/\/$/, '');
  return (
    <header className="border-b border-line bg-white">
      <p className="bg-progress-bg px-4 py-1.5 text-center text-sm text-progress">
        Учебный прототип: реквизиты вымышлены, деньги не списываются
      </p>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 pt-2 sm:px-6">
        <span className="font-semibold">Кабинет покупателя</span>
        <span className="text-sm text-muted sm:order-last sm:ml-auto">{payer}</span>
        <nav aria-label="Разделы" className="flex w-full gap-6 sm:w-auto">
          {TABS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              aria-current={to === current ? 'page' : undefined}
              className="inline-flex min-h-11 items-center border-b-2 border-transparent text-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:font-medium aria-[current=page]:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
