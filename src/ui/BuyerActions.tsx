import { useState } from 'react';
import type { SendEvent } from '../data/useOrder.ts';
import { formatMoney, positions } from '../domain/format.ts';
import { availableEvents } from '../domain/machine.ts';
import type { Invoice } from '../domain/pricing.ts';
import type { EventType, OrderState } from '../domain/types.ts';
import { Button } from './Button.tsx';
import { Dialog } from './Dialog.tsx';

const LABELS: Partial<Record<EventType, string>> = {
  EXCLUDE_PENDING_ITEM: 'Продолжить без позиции 10',
  RESTORE_PENDING_ITEM: 'Вернуть позицию 10 в подбор',
  APPROVE: 'Подтвердить заказ',
  REQUEST_CHANGES: 'Попросить изменения',
  REPORT_PAYMENT: 'Отметить оплату',
  CONFIRM_RECEIPT: 'Подтвердить получение',
  CANCEL: 'Отменить заявку',
};

const ORDER: EventType[] = [
  'APPROVE',
  'REPORT_PAYMENT',
  'CONFIRM_RECEIPT',
  'EXCLUDE_PENDING_ITEM',
  'REQUEST_CHANGES',
  'RESTORE_PENDING_ITEM',
  'CANCEL',
];
const PRIMARY: EventType[] = ['APPROVE', 'REPORT_PAYMENT', 'CONFIRM_RECEIPT'];

interface Props {
  state: OrderState;
  invoice: Invoice | null;
  send: SendEvent;
  /** На экране счёта нужны только действия с оплатой. */
  only?: EventType[];
}

export function BuyerActions({ state, invoice, send, only }: Props) {
  const [dialog, setDialog] = useState<EventType | null>(null);
  const [comment, setComment] = useState('');

  const available = availableEvents(state, 'buyer');
  const actions = ORDER.filter((type) => available.includes(type) && (!only || only.includes(type)));
  if (!actions.length) return null;

  const close = () => setDialog(null);
  const confirm = (type: EventType) => {
    void send(type, type === 'REQUEST_CHANGES' ? comment.trim() : undefined);
    setComment('');
    close();
  };
  // Действия, которые легко вернуть, выполняются сразу, остальные просят подтверждения.
  const click = (type: EventType) =>
    type === 'EXCLUDE_PENDING_ITEM' || type === 'RESTORE_PENDING_ITEM' ? confirm(type) : setDialog(type);

  const sum = invoice ? formatMoney(invoice.total) : '';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      {actions.map((type) => (
        <Button
          key={type}
          variant={PRIMARY.includes(type) ? 'primary' : type === 'CANCEL' ? 'quiet' : 'secondary'}
          onClick={() => click(type)}
        >
          {LABELS[type]}
        </Button>
      ))}

      {dialog === 'APPROVE' && invoice && (
        <Dialog
          title={`Подтвердить заказ на ${sum}?`}
          confirmLabel="Подтвердить заказ"
          closeLabel="Вернуться к проверке"
          onConfirm={() => confirm('APPROVE')}
          onClose={close}
        >
          <p>В заказе {positions(invoice.lineCount)}. После подтверждения изменить состав в кабинете нельзя.</p>
          {state.pendingItem === 'excluded' && (
            <p className="mt-2">Позиция 10 в заказ не войдёт.</p>
          )}
        </Dialog>
      )}
      {dialog === 'REPORT_PAYMENT' && invoice && (
        <Dialog
          title="Отметить счёт оплаченным?"
          confirmLabel="Отметить оплату"
          closeLabel="Ещё не оплачено"
          onConfirm={() => confirm('REPORT_PAYMENT')}
          onClose={close}
        >
          <p>
            Счёт {invoice.number} на {sum}. Продавец проверит поступление. После отметки отменить заявку
            в кабинете нельзя.
          </p>
          <p className="mt-2 text-muted">Оплата учебная: деньги не списываются.</p>
        </Dialog>
      )}
      {dialog === 'CONFIRM_RECEIPT' && (
        <Dialog
          title="Заказ у вас?"
          confirmLabel="Подтвердить получение"
          closeLabel="Ещё не получен"
          onConfirm={() => confirm('CONFIRM_RECEIPT')}
          onClose={close}
        >
          <p>Подтвердите, если товары и количество совпадают с заказом. Заявка закроется.</p>
        </Dialog>
      )}
      {dialog === 'CANCEL' && (
        <Dialog
          title="Отменить заявку?"
          confirmLabel="Отменить заявку"
          closeLabel="Оставить заявку"
          onConfirm={() => confirm('CANCEL')}
          onClose={close}
        >
          <p>Продавец прекратит работу с ней. Вернуть отменённую заявку нельзя.</p>
        </Dialog>
      )}
      {dialog === 'REQUEST_CHANGES' && (
        <Dialog
          title="Что изменить в предложении?"
          confirmLabel="Отправить продавцу"
          closeLabel="Вернуться к проверке"
          onConfirm={() => confirm('REQUEST_CHANGES')}
          onClose={close}
        >
          <label htmlFor="comment" className="block font-medium">
            Замечание
          </label>
          <p id="comment-hint" className="text-sm text-muted">
            Укажите номер позиции и что в ней не подходит.
          </p>
          <textarea
            id="comment"
            aria-describedby="comment-hint"
            required
            maxLength={500}
            rows={4}
            value={comment}
            onChange={(event) => {
              setComment(event.target.value);
              event.target.setCustomValidity(event.target.value.trim() ? '' : 'Напишите, что изменить');
            }}
            className="mt-2 w-full rounded-md border border-[#8b97a7] px-3 py-2"
          />
        </Dialog>
      )}
    </div>
  );
}
