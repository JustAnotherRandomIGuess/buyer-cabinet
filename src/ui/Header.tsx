import { NavLink } from 'react-router';
import { INVOICE_PATH, ORDER_PATH } from '../routes.ts';

const tab = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 items-center border-b-2 ${
    isActive ? 'border-accent font-medium text-ink' : 'border-transparent text-muted hover:text-ink'
  }`;

export function Header({ payer }: { payer?: string }) {
  return (
    <header className="border-b border-line bg-white">
      <p className="bg-progress-bg px-4 py-1.5 text-center text-sm text-progress">
        Учебный прототип: реквизиты вымышлены, деньги не списываются
      </p>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 pt-2 sm:px-6">
        <span className="font-semibold">Кабинет покупателя</span>
        <span className="text-sm text-muted sm:order-last sm:ml-auto">{payer}</span>
        <nav aria-label="Разделы" className="flex w-full gap-6 sm:w-auto">
          <NavLink to={ORDER_PATH} end className={tab}>
            Заявка
          </NavLink>
          <NavLink to={INVOICE_PATH} className={tab}>
            Счёт и оплата
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
