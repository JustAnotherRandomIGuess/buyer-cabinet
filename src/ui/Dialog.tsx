import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Button } from './Button.tsx';

interface Props {
  title: string;
  confirmLabel: string;
  closeLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** Нативный dialog сам удерживает фокус, закрывается по Esc и возвращает фокус на кнопку. */
export function Dialog({ title, confirmLabel, closeLabel, onConfirm, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // Именно layout-эффект: закрыть диалог нужно до удаления из DOM, иначе фокус не вернётся на кнопку.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-lg bg-white p-5 text-ink sm:p-6"
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onConfirm();
        }}
      >
        <h2 id="dialog-title" className="text-xl font-semibold">
          {title}
        </h2>
        <div className="mt-3">{children}</div>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse sm:justify-start">
          <Button type="submit" variant="primary">
            {confirmLabel}
          </Button>
          <Button onClick={onClose}>{closeLabel}</Button>
        </div>
      </form>
    </dialog>
  );
}
