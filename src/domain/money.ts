const integerFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

/**
 * Formats an amount stored in integer kopecks as a Russian ruble amount.
 * Whole rubles omit the fractional part, so 13_178_600 becomes «131 786 ₽».
 */
export function formatMoney(kopecks: number): string {
  if (!Number.isSafeInteger(kopecks)) {
    throw new RangeError('Сумма должна быть целым числом копеек');
  }

  const negative = kopecks < 0;
  const absolute = Math.abs(kopecks);
  const rubles = Math.floor(absolute / 100);
  const cents = absolute % 100;
  const rublesText = integerFormatter.format(rubles);
  const amount = cents === 0 ? rublesText : `${rublesText},${String(cents).padStart(2, '0')}`;

  return `${negative ? '−' : ''}${amount}\u00A0₽`;
}

/** 131786 → «131 786,00» — for the invoice-style line items where kopecks are useful. */
export function formatAmount(kopecks: number): string {
  if (!Number.isSafeInteger(kopecks)) {
    throw new RangeError('Сумма должна быть целым числом копеек');
  }

  const absolute = Math.abs(kopecks);
  const rubles = Math.floor(absolute / 100);
  const cents = absolute % 100;
  const rublesText = integerFormatter.format(rubles);
  return `${kopecks < 0 ? '−' : ''}${rublesText},${String(cents).padStart(2, '0')}`;
}

/** Visual typography for the source value: «2-3 рабочих дня» → «2–3 рабочих дня». */
export function formatShippingEta(shippingEta: string): string {
  return shippingEta.replace(/(\d)-(\d)/g, '$1–$2');
}

export function formatQuantity(quantity: number, unit: string): string {
  return `${integerFormatter.format(quantity)} ${unit}`;
}
