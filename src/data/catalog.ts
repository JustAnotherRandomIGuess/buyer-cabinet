import type { Catalog } from '../domain/types.ts';

const url = (path: string) => `${import.meta.env.BASE_URL}${path}`;
export const invoiceUrl = (filename: string) => url(`files/${filename}`);

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(url(path));
  if (!response.ok) throw new Error(`Не удалось загрузить ${path}: ${response.status}`);
  return (await response.json()) as T;
}

let cache: Promise<Catalog> | null = null;

export function fetchCatalog(): Promise<Catalog> {
  cache ??= Promise.all([
    getJson<Catalog['order']>('data/order.json'),
    getJson<Catalog['demoOffer']>('data/demo-offer.json'),
  ])
    .then(([order, demoOffer]) => ({ order, demoOffer }))
    .catch((error: unknown) => {
      cache = null;
      throw error;
    });
  return cache;
}
