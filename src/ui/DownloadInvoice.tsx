import { Download } from 'lucide-react';
import { invoiceUrl } from '../data/catalog.ts';
import type { Invoice } from '../domain/pricing.ts';
import { buttonClass } from './Button.tsx';

export function DownloadInvoice({ invoice }: { invoice: Invoice }) {
  return (
    <a
      href={invoiceUrl(invoice.filename)}
      download={`Счёт ${invoice.number.replace('/', '-')}.pdf`}
      className={buttonClass('secondary')}
    >
      <Download aria-hidden size={18} />
      Скачать счёт, PDF
    </a>
  );
}
