// Собирает вторую редакцию учебного счёта, с позицией 10.
// Цены берутся из тех же JSON, что и в кабинете. Печатает PDF установленный Chrome.
// Запуск: npm run invoice (путь к браузеру можно задать в CHROME_PATH).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const read = (name) => JSON.parse(readFileSync(`public/data/${name}`, 'utf8'));
const order = read('order.json');
const offer = read('demo-offer.json');
const money = (kopecks) =>
  new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 }).format(kopecks / 100);

const items = order.items.map((item) =>
  item.id === offer.itemId
    ? { ...item, ...offer, lineTotalKopecks: offer.unitPriceKopecks * item.quantity }
    : item,
);
const total = items.reduce((sum, item) => sum + item.lineTotalKopecks, 0);
const { payer } = order;

const html = `<!doctype html><html lang="ru"><meta charset="utf-8"><title>Учебный счёт ${offer.invoice.number}</title>
<style>
@page{size:A4;margin:18mm 16mm}body{font:10pt Arial,sans-serif;color:#1b2430}h1{font-size:20pt;margin:0 0 4pt}
.warn{background:#fff3dc;border:1px solid #d9a441;padding:8pt;margin:12pt 0;font-weight:bold}
table{width:100%;border-collapse:collapse;margin:14pt 0}th,td{text-align:left;padding:6pt 5pt;border-bottom:1px solid #dde2e8}
.n{text-align:right;white-space:nowrap}.total{text-align:right;font-size:15pt;font-weight:bold}p{margin:4pt 0}
</style>
<h1>УЧЕБНЫЙ СЧЁТ</h1><b>${offer.invoice.number} / Заявка № ${order.number}</b>
<div class="warn">ВЫМЫШЛЕННЫЕ ДАННЫЕ. НЕ ДЛЯ РЕАЛЬНЫХ ПЛАТЕЖЕЙ.<br>Вторая редакция, сделана для демо: цена позиции ${offer.itemId} придумана.</div>
<p>Поставщик: ООО Учебный поставщик (вымышленная организация).</p>
<p>Плательщик: ${payer.name}, ИНН ${payer.inn} / КПП ${payer.kpp}</p><p>${payer.address} / ${payer.email}</p>
<table><tr><th>№</th><th>Товар поставщика</th><th class="n">Кол-во</th><th class="n">Цена, руб.</th><th class="n">Сумма, руб.</th></tr>
${items
  .map(
    (item) =>
      `<tr><td>${item.id}</td><td>${item.supplierName}${item.id === offer.itemId ? ' (демо-цена)' : ''}</td><td class="n">${item.quantity} ${item.unit}</td><td class="n">${money(item.unitPriceKopecks)}</td><td class="n">${money(item.lineTotalKopecks)}</td></tr>`,
  )
  .join('\n')}</table>
<p class="total">Итого: ${money(total)} руб.</p><p>Отдельное начисление НДС не предусмотрено.</p></html>`;

const dir = mkdtempSync(join(tmpdir(), 'invoice-'));
const page = join(dir, 'invoice.html');
writeFileSync(page, html);
const chrome = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
execFileSync(chrome, [
  '--headless',
  `--user-data-dir=${join(dir, 'profile')}`,
  '--no-pdf-header-footer',
  `--print-to-pdf=${resolve('public/files', offer.invoice.filename)}`,
  pathToFileURL(page).href,
]);
console.log(`${offer.invoice.filename}: ${money(total)} руб.`);
