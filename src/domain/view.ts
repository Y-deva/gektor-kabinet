import type { Order, OrderSummary, ScenarioId } from './types';
import { isSafeInvoiceFilename, isSafeInvoiceUrl, summarizeItems, OrderDataError } from './order';
import { DEMO_SCENARIOS, type DemoScenario } from './scenarios';

export interface OrderView {
  scenarioId: ScenarioId;
  scenario: DemoScenario;
  order: Order;
  summary: OrderSummary;
  invoiceUrl: string;
  invoiceFilename: string;
}

/**
 * Values used only by demo scenarios to price the pending line.
 * They are intentionally absent from the base dataset: the source order keeps
 * 9 matched positions, 1 pending position and the 131 786 ₽ subtotal.
 */
export const DEMO_PENDING_MATCH = {
  supplierName: 'Тройник ПВХ для наружной канализации DN160/110, 45°',
  supplierSku: 'DEMO-010',
  unitPriceKopecks: 189_000,
  shippingEta: '5-7 рабочих дней после оплаты',
} as const;

export function buildOrderView(baseOrder: Order, scenarioId: ScenarioId): OrderView {
  const scenario = DEMO_SCENARIOS[scenarioId];
  if (!scenario) {
    throw new OrderDataError(`Неизвестное демо-состояние: ${String(scenarioId)}`);
  }

  const items = scenario.demoMatchPending
    ? baseOrder.items.map((item) => {
        if (item.status !== 'pending') {
          return item;
        }
        const lineTotalKopecks = DEMO_PENDING_MATCH.unitPriceKopecks * item.quantity;
        return {
          ...item,
          supplierName: DEMO_PENDING_MATCH.supplierName,
          supplierSku: DEMO_PENDING_MATCH.supplierSku,
          unitPriceKopecks: DEMO_PENDING_MATCH.unitPriceKopecks,
          lineTotalKopecks,
          shippingEta: DEMO_PENDING_MATCH.shippingEta,
          status: 'matched' as const,
          isDemoMatch: true,
        };
      })
    : baseOrder.items;

  const summary = summarizeItems(items);
  const order: Order = {
    ...baseOrder,
    items,
    processedCount: summary.matchedCount,
    totalCount: summary.totalCount,
    totalKopecks: summary.matchedTotalKopecks,
    invoice: {
      ...baseOrder.invoice,
      url: scenario.invoiceUrl,
      filename: scenario.invoiceFilename,
    },
  };

  if (!isSafeInvoiceUrl(scenario.invoiceUrl) || !isSafeInvoiceFilename(scenario.invoiceFilename)) {
    throw new OrderDataError('Ссылка на счёт не прошла проверку');
  }

  return {
    scenarioId,
    scenario,
    order,
    summary,
    invoiceUrl: scenario.invoiceUrl,
    invoiceFilename: scenario.invoiceFilename,
  };
}
