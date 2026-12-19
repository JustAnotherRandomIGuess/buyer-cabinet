import { useEffect } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router';
import { useOrder } from './data/useOrder.ts';
import { InvoicePage } from './pages/InvoicePage.tsx';
import { OrderPage } from './pages/OrderPage.tsx';
import { INVOICE_PATH, ORDER_PATH } from './routes.ts';
import { buttonClass } from './ui/Button.tsx';
import { DemoPanel } from './ui/DemoPanel.tsx';
import { Header } from './ui/Header.tsx';
import { LoadError, Loading, Notice } from './ui/States.tsx';

export function App() {
  const store = useOrder();
  const { pathname } = useLocation();
  const { snapshot, loadFailed } = store;

  useEffect(() => {
    // Скобки нужны: в новых браузерах scrollTo возвращает Promise, а React ждёт функцию очистки.
    window.scrollTo(0, 0);
  }, [pathname]);

  const screen = (Page: typeof OrderPage) => {
    if (loadFailed) return <LoadError onRetry={() => void store.reload()} />;
    if (!snapshot) return <Loading />;
    return <Page snapshot={snapshot} send={store.send} />;
  };

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-white focus:p-3"
      >
        Перейти к содержанию
      </a>
      <Header payer={snapshot?.catalog.order.payer.name} />
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8">
        {store.actionError && <Notice>{store.actionError}</Notice>}
        {snapshot?.recovered && !loadFailed && (
          <Notice>Сохранённые данные не удалось прочитать, поэтому заявка открыта с начала демо.</Notice>
        )}
        <Routes>
          <Route path="/" element={<Navigate to={ORDER_PATH} replace />} />
          <Route path={ORDER_PATH} element={screen(OrderPage)} />
          <Route path={INVOICE_PATH} element={screen(InvoicePage)} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <DemoPanel store={store} />
    </div>
  );
}

function NotFound() {
  useEffect(() => {
    document.title = 'Страница не найдена | Кабинет покупателя';
  }, []);
  return (
    <section className="max-w-xl py-10">
      <h1 className="text-2xl font-semibold">Такой страницы нет</h1>
      <p className="mt-3 mb-6 text-muted">Проверьте адрес или откройте вашу заявку № 853933.</p>
      <Link to={ORDER_PATH} className={buttonClass('primary')}>
        Открыть заявку
      </Link>
    </section>
  );
}
