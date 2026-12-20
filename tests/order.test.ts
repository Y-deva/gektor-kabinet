import { describe, expect, it } from 'vitest';
import rawOrder from '../src/data/order.json';
import {
  OrderDataError,
  isSafeInvoiceFilename,
  isSafeInvoiceUrl,
  parseOrder,
  summarizeItems,
} from '../src/domain/order';
import { formatAmount, formatMoney, formatQuantity, formatShippingEta } from '../src/domain/money';

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Ожидался объект');
  }
  return value as Record<string, unknown>;
}

function rawItems(raw: Record<string, unknown>): Record<string, unknown>[] {
  const items = raw.items;
  if (!Array.isArray(items)) {
    throw new Error('Ожидался массив позиций');
  }
  return items.map((item) => asRecord(item));
}

function rawCopy(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(rawOrder)) as Record<string, unknown>;
}

describe('parseOrder', () => {
  it('разбирает учебную заявку без потерь', () => {
    const order = parseOrder(rawOrder);

    expect(order.number).toBe('853933');
    expect(order.items).toHaveLength(10);
    expect(order.processedCount).toBe(9);
    expect(order.totalCount).toBe(10);
    expect(order.totalKopecks).toBe(13_178_600);
    expect(order.invoice.url).toBe('/materials/invoice-demo.pdf');
    expect(order.invoice.filename).toBe('invoice-demo.pdf');

    const pending = order.items.find((item) => item.status === 'pending');
    expect(pending).toMatchObject({
      id: 10,
      clientName: 'Тройник DN160/110 45°',
      quantity: 4,
      unit: 'шт.',
      supplierName: null,
      unitPriceKopecks: null,
      lineTotalKopecks: null,
      shippingEta: null,
    });
    expect(order.items.every((item) => item.isDemoMatch === false)).toBe(true);
  });

  it('отклоняет строку, сумма которой не совпадает с ценой × количество', () => {
    const raw = rawCopy();
    const first = rawItems(raw)[0];
    if (!first) throw new Error('Нет первой позиции');
    first.lineTotalKopecks = 1;

    expect(() => parseOrder(raw)).toThrowError(OrderDataError);
    expect(() => parseOrder(raw)).toThrowError(/lineTotalKopecks/);
  });

  it('отклоняет расхождение итога, количества и обработанных позиций', () => {
    const totalRaw = rawCopy();
    totalRaw.totalKopecks = 13_178_601;
    expect(() => parseOrder(totalRaw)).toThrowError(/totalKopecks/);

    const countRaw = rawCopy();
    countRaw.processedCount = 10;
    expect(() => parseOrder(countRaw)).toThrowError(/processedCount/);

    const totalCountRaw = rawCopy();
    totalCountRaw.totalCount = 11;
    expect(() => parseOrder(totalCountRaw)).toThrowError(/totalCount/);
  });

  it('отклоняет повторяющиеся идентификаторы позиций', () => {
    const raw = rawCopy();
    const items = rawItems(raw);
    const second = items[1];
    if (!second) throw new Error('Нет второй позиции');
    second.id = 1;

    expect(() => parseOrder(raw)).toThrowError(/повторяется/);
  });

  it('не пропускает путь к счёту за пределы /materials и произвольные имена', () => {
    const raw = rawCopy();
    const invoice = asRecord(raw.invoice);
    invoice.url = '/materials/../secret.pdf';
    expect(() => parseOrder(raw)).toThrowError(/invoice\.url/);

    expect(isSafeInvoiceUrl('/materials/invoice-demo.pdf')).toBe(true);
    expect(isSafeInvoiceUrl('/materials/invoice-demo.pdf?x=1')).toBe(false);
    expect(isSafeInvoiceUrl('https://evil.example/materials/invoice.pdf')).toBe(false);
    expect(isSafeInvoiceFilename('invoice-demo.pdf')).toBe(true);
    expect(isSafeInvoiceFilename('../../etc/passwd')).toBe(false);
    expect(isSafeInvoiceFilename('invoice demo.pdf')).toBe(false);
  });

  it('требует RUB и запрещает цену у ожидающей позиции', () => {
    const currencyRaw = rawCopy();
    currencyRaw.currency = 'USD';
    expect(() => parseOrder(currencyRaw)).toThrowError(/currency/);

    const pendingRaw = rawCopy();
    const pending = rawItems(pendingRaw).find((item) => item.status === 'pending');
    if (!pending) throw new Error('Нет ожидающей позиции');
    pending.unitPriceKopecks = 100;
    expect(() => parseOrder(pendingRaw)).toThrowError(/позиции в ожидании/);
  });
});

describe('summarizeItems', () => {
  it('считает только подобранные позиции', () => {
    const order = parseOrder(rawOrder);
    const summary = summarizeItems(order.items);

    expect(summary.totalCount).toBe(10);
    expect(summary.matchedCount).toBe(9);
    expect(summary.pendingCount).toBe(1);
    expect(summary.matchedTotalKopecks).toBe(13_178_600);
    expect(summary.pendingItems.map((item) => item.id)).toEqual([10]);
  });
});

describe('денежные форматы', () => {
  it('форматирует рубли без дробной части при нулевых копейках', () => {
    expect(formatMoney(13_178_600)).toBe('131\u00A0786\u00A0₽');
    expect(formatMoney(100)).toBe('1\u00A0₽');
    expect(formatMoney(150)).toBe('1,50\u00A0₽');
    expect(formatMoney(0)).toBe('0\u00A0₽');
    expect(formatMoney(-150)).toBe('−1,50\u00A0₽');
    expect(formatAmount(13_178_600)).toBe('131\u00A0786,00');
  });

  it('защищается от нецелых копеек', () => {
    expect(() => formatMoney(10.5)).toThrowError(RangeError);
    expect(() => formatAmount(Number.NaN)).toThrowError(RangeError);
  });

  it('нормализует сроки и количество', () => {
    expect(formatShippingEta('2-3 рабочих дня после оплаты')).toBe('2–3 рабочих дня после оплаты');
    expect(formatQuantity(1500, 'шт.')).toBe('1\u00A0500 шт.');
  });
});
