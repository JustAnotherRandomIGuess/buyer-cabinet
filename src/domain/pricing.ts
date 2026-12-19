import type { Catalog, OrderState } from './types.ts';

export interface OrderLine {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPrice: number | null;
  total: number | null;
  shippingEta: string | null;
  status: 'matched' | 'pending' | 'excluded';
  isDemo: boolean;
}

export interface Invoice {
  number: string;
  filename: string;
  total: number;
  lineCount: number;
  isDemo: boolean;
}

/** Строки заявки с учётом текущего этапа. Все суммы в копейках. */
export function buildLines({ order, demoOffer }: Catalog, state: OrderState): OrderLine[] {
  return order.items.map((item): OrderLine => {
    const base = {
      id: item.id,
      clientName: item.clientName,
      quantity: item.quantity,
      unit: item.unit,
    };
    const withoutOffer = (status: 'pending' | 'excluded'): OrderLine => ({
      ...base,
      supplierName: null,
      supplierSku: null,
      unitPrice: null,
      total: null,
      shippingEta: null,
      status,
      isDemo: false,
    });

    if (state.stage === 'received') return withoutOffer('pending');

    if (item.status === 'pending') {
      if (state.pendingItem === 'excluded') return withoutOffer('excluded');
      if (state.pendingItem === 'searching' || item.id !== demoOffer.itemId) {
        return withoutOffer('pending');
      }
      return {
        ...base,
        supplierName: demoOffer.supplierName,
        supplierSku: demoOffer.supplierSku,
        unitPrice: demoOffer.unitPriceKopecks,
        total: demoOffer.unitPriceKopecks * item.quantity,
        shippingEta: demoOffer.shippingEta,
        status: 'matched',
        isDemo: true,
      };
    }

    return {
      ...base,
      supplierName: item.supplierName,
      supplierSku: item.supplierSku,
      unitPrice: item.unitPriceKopecks,
      total: item.unitPriceKopecks === null ? null : item.unitPriceKopecks * item.quantity,
      shippingEta: item.shippingEta,
      status: 'matched',
      isDemo: false,
    };
  });
}

export interface Totals {
  /** null, пока не оценена ни одна позиция: ноль выглядел бы как «бесплатно». */
  total: number | null;
  priced: number;
  pending: number;
  excluded: number;
  count: number;
}

export function calcTotals(lines: OrderLine[]): Totals {
  const priced = lines.filter((line) => line.total !== null);
  return {
    total: priced.length ? priced.reduce((sum, line) => sum + (line.total ?? 0), 0) : null,
    priced: priced.length,
    pending: lines.filter((line) => line.status === 'pending').length,
    excluded: lines.filter((line) => line.status === 'excluded').length,
    count: lines.length,
  };
}

/** До начала подбора счёта ещё нет, после отмены он больше не действует. */
export function currentInvoice(catalog: Catalog, state: OrderState): Invoice | null {
  if (state.stage === 'received' || state.stage === 'cancelled') return null;
  const { total, priced } = calcTotals(buildLines(catalog, state));
  if (total === null) return null;
  const isDemo = state.pendingItem === 'offered';
  const { number, filename } = isDemo ? catalog.demoOffer.invoice : catalog.order.invoice;
  return { number, filename, total, lineCount: priced, isDemo };
}
