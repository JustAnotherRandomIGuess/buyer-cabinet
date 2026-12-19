const rubles = (digits: number) =>
  new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const whole = rubles(0);
const exact = rubles(2);
const plain = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateTime = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});
const shortDate = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' });

/** 13178600 → «131 786 ₽». Копейки видны, только если они есть. */
export const formatMoney = (kopecks: number) =>
  (kopecks % 100 === 0 ? whole : exact).format(kopecks / 100);

/** Для столбцов таблицы: всегда две цифры после запятой, чтобы разряды стояли ровно. */
export const formatAmount = (kopecks: number) => plain.format(kopecks / 100);

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const formatDate = (iso: string) => shortDate.format(new Date(iso));

const rules = new Intl.PluralRules('ru-RU');
export function positions(n: number): string {
  const form = rules.select(n);
  return `${n} ${form === 'one' ? 'позиция' : form === 'few' ? 'позиции' : 'позиций'}`;
}
