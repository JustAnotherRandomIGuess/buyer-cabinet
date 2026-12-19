import type { ReactNode } from 'react';
import { Button } from './Button.tsx';

export function Loading() {
  return (
    <div role="status" aria-label="Загружаем заявку" className="animate-pulse motion-reduce:animate-none">
      <div className="h-4 w-40 rounded bg-line" />
      <div className="mt-5 h-9 w-full max-w-lg rounded bg-line" />
      <div className="mt-4 h-4 w-full max-w-md rounded bg-line" />
      <div className="mt-10 h-72 rounded bg-line" />
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <section role="alert" className="max-w-xl py-10">
      <h1 className="text-2xl font-semibold">Не удалось загрузить заявку</h1>
      <p className="mt-3 mb-6 text-muted">
        С самой заявкой ничего не случилось. Проверьте интернет и попробуйте ещё раз.
      </p>
      <Button variant="primary" onClick={onRetry}>
        Загрузить снова
      </Button>
    </section>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mb-6 border-l-4 border-action bg-action-bg px-4 py-3 text-action">
      {children}
    </p>
  );
}
