import type { BuyerRequisites, InvoiceDocument, Order, OrderItem, OrderSummary } from './types';

export class OrderDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrderDataError';
  }
}

const SAFE_INVOICE_URL = /^\/materials\/[a-z0-9][a-z0-9-]*\.pdf$/i;
const SAFE_INVOICE_FILENAME = /^[a-z0-9][a-z0-9-]*\.pdf$/i;

export function isSafeInvoiceUrl(value: string): boolean {
  return SAFE_INVOICE_URL.test(value) && !value.includes('..');
}

export function isSafeInvoiceFilename(value: string): boolean {
  return SAFE_INVOICE_FILENAME.test(value) && !value.includes('..');
}

function fail(path: string, reason: string): never {
  throw new OrderDataError(`${path}: ${reason}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(source: Record<string, unknown>, key: string, path: string): string {
  const value = source[key];
  if (typeof value !== 'string' || value.trim() === '') {
    fail(`${path}.${key}`, 'ожидается непустая строка');
  }
  return value;
}

function readNullableString(
  source: Record<string, unknown>,
  key: string,
  path: string,
): string | null {
  const value = source[key];
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    fail(`${path}.${key}`, 'ожидается непустая строка или null');
  }
  return value;
}

function readInteger(source: Record<string, unknown>, key: string, path: string): number {
  const value = source[key];
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    fail(`${path}.${key}`, 'ожидается целое неотрицательное число');
  }
  return value;
}

function readPositiveInteger(source: Record<string, unknown>, key: string, path: string): number {
  const value = readInteger(source, key, path);
  if (value === 0) {
    fail(`${path}.${key}`, 'ожидается положительное целое число');
  }
  return value;
}

function parsePayer(raw: unknown): BuyerRequisites {
  if (!isRecord(raw)) {
    fail('payer', 'ожидается объект');
  }
  if (typeof raw.isFictional !== 'boolean') {
    fail('payer.isFictional', 'ожидается boolean');
  }
  return {
    name: readString(raw, 'name', 'payer'),
    inn: readString(raw, 'inn', 'payer'),
    kpp: readString(raw, 'kpp', 'payer'),
    address: readString(raw, 'address', 'payer'),
    email: readString(raw, 'email', 'payer'),
    isFictional: raw.isFictional,
    note: readString(raw, 'note', 'payer'),
  };
}

function parseInvoice(raw: unknown): InvoiceDocument {
  if (!isRecord(raw)) {
    fail('invoice', 'ожидается объект');
  }
  if (typeof raw.isTraining !== 'boolean') {
    fail('invoice.isTraining', 'ожидается boolean');
  }
  const url = readString(raw, 'url', 'invoice');
  if (!isSafeInvoiceUrl(url)) {
    fail('invoice.url', 'ожидается относительный путь к PDF в /materials/');
  }
  const filename = readString(raw, 'filename', 'invoice');
  if (!isSafeInvoiceFilename(filename)) {
    fail('invoice.filename', 'ожидается имя PDF-файла');
  }
  return {
    number: readString(raw, 'number', 'invoice'),
    filename,
    url,
    isTraining: raw.isTraining,
    note: readString(raw, 'note', 'invoice'),
  };
}

function parseItem(raw: unknown, index: number): OrderItem {
  const path = `items[${index}]`;
  if (!isRecord(raw)) {
    fail(path, 'ожидается объект');
  }

  const id = readPositiveInteger(raw, 'id', path);
  const clientName = readString(raw, 'clientName', path);
  const quantity = readPositiveInteger(raw, 'quantity', path);
  const unit = readString(raw, 'unit', path);
  const status = raw.status;

  if (status !== 'matched' && status !== 'pending') {
    fail(`${path}.status`, 'ожидается matched или pending');
  }

  if (status === 'matched') {
    const supplierName = readString(raw, 'supplierName', path);
    const supplierSku = readString(raw, 'supplierSku', path);
    const unitPriceKopecks = readInteger(raw, 'unitPriceKopecks', path);
    const lineTotalKopecks = readInteger(raw, 'lineTotalKopecks', path);
    const shippingEta = readNullableString(raw, 'shippingEta', path);

    if (!Number.isSafeInteger(unitPriceKopecks * quantity)) {
      fail(`${path}.unitPriceKopecks`, 'слишком большое значение');
    }
    if (lineTotalKopecks !== unitPriceKopecks * quantity) {
      fail(`${path}.lineTotalKopecks`, 'не совпадает с quantity × unitPriceKopecks');
    }

    return {
      id,
      clientName,
      supplierName,
      supplierSku,
      quantity,
      unit,
      unitPriceKopecks,
      lineTotalKopecks,
      shippingEta,
      status: 'matched',
      isDemoMatch: false,
    };
  }

  if (
    raw.supplierName !== null ||
    raw.supplierSku !== null ||
    raw.unitPriceKopecks !== null ||
    raw.lineTotalKopecks !== null ||
    raw.shippingEta !== null
  ) {
    fail(path, 'у позиции в ожидании не должно быть цены, поставщика и срока');
  }

  return {
    id,
    clientName,
    supplierName: null,
    supplierSku: null,
    quantity,
    unit,
    unitPriceKopecks: null,
    lineTotalKopecks: null,
    shippingEta: null,
    status: 'pending',
    isDemoMatch: false,
  };
}

export function summarizeItems(items: readonly OrderItem[]): OrderSummary {
  const matchedItems: OrderItem[] = [];
  const pendingItems: OrderItem[] = [];
  let matchedTotalKopecks = 0;

  for (const item of items) {
    if (item.status === 'matched') {
      if (item.lineTotalKopecks === null) {
        throw new OrderDataError(
          `items[${item.id}].lineTotalKopecks: у подобранной позиции нет суммы`,
        );
      }
      matchedTotalKopecks += item.lineTotalKopecks;
      matchedItems.push(item);
    } else {
      pendingItems.push(item);
    }
  }

  if (!Number.isSafeInteger(matchedTotalKopecks)) {
    throw new OrderDataError('Итог по позициям превышает безопасное целое число копеек');
  }

  return {
    totalCount: items.length,
    matchedCount: matchedItems.length,
    pendingCount: pendingItems.length,
    matchedTotalKopecks,
    matchedItems,
    pendingItems,
  };
}

/**
 * Validates the raw order document and normalises nullable fields.
 * The data is a mock training dataset, but it is still treated as untrusted input:
 * money is integer kopecks, line totals are recomputed, and invoice links are same-origin PDFs.
 */
export function parseOrder(raw: unknown): Order {
  if (!isRecord(raw)) {
    fail('order', 'ожидается объект');
  }

  const number = readString(raw, 'number', 'order');
  const paymentStatus = readString(raw, 'paymentStatus', 'order');
  const processedCount = readInteger(raw, 'processedCount', 'order');
  const totalCount = readInteger(raw, 'totalCount', 'order');
  const currency = readString(raw, 'currency', 'order');
  const totalKopecks = readInteger(raw, 'totalKopecks', 'order');
  const processingNote = readString(raw, 'processingNote', 'order');

  if (currency !== 'RUB') {
    fail('order.currency', 'поддерживается только RUB');
  }
  if (!Array.isArray(raw.items) || raw.items.length === 0) {
    fail('order.items', 'ожидается непустой массив позиций');
  }

  const items = raw.items.map((item, index) => parseItem(item, index));
  const ids = new Set<number>();
  for (const item of items) {
    if (ids.has(item.id)) {
      fail(`items[id=${item.id}]`, 'идентификатор позиции повторяется');
    }
    ids.add(item.id);
  }

  const summary = summarizeItems(items);

  if (totalCount !== summary.totalCount) {
    fail('order.totalCount', 'не совпадает с количеством позиций');
  }
  if (processedCount !== summary.matchedCount) {
    fail('order.processedCount', 'не совпадает с количеством подобранных позиций');
  }
  if (totalKopecks !== summary.matchedTotalKopecks) {
    fail('order.totalKopecks', 'не совпадает с суммой подобранных позиций');
  }

  const payer = parsePayer(raw.payer);
  const invoice = parseInvoice(raw.invoice);

  return {
    number,
    paymentStatus,
    processedCount,
    totalCount,
    currency,
    totalKopecks,
    payer,
    invoice,
    items,
    processingNote,
  };
}
