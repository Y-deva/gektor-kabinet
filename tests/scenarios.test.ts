import { describe, expect, it } from 'vitest';
import rawOrder from '../src/data/order.json';
import { OrderDataError, parseOrder } from '../src/domain/order';
import { buildOrderView, DEMO_PENDING_MATCH } from '../src/domain/view';
import { getScenarioCopy } from '../src/domain/copy';
import {
  DEMO_SCENARIOS,
  SCENARIO_IDS,
  getPaymentStep,
  getProcessingStep,
  getProcessingStepIndex,
  isScenarioId,
} from '../src/domain/scenarios';
import type { ScenarioId } from '../src/domain/types';

const baseOrder = parseOrder(rawOrder);

describe('buildOrderView', () => {
  it('в базовом состоянии сохраняет учебные данные и предварительный счёт', () => {
    const view = buildOrderView(baseOrder, 'sourcing');

    expect(view.summary.matchedCount).toBe(9);
    expect(view.summary.pendingCount).toBe(1);
    expect(view.order.totalKopecks).toBe(13_178_600);
    expect(view.order.items.filter((item) => item.isDemoMatch)).toHaveLength(0);
    expect(view.invoiceUrl).toBe('/materials/invoice-demo.pdf');
    expect(view.invoiceFilename).toBe('invoice-demo.pdf');
    expect(view.scenario.requiresAction).toBe(false);
  });

  it('в следующих состояниях условно подбирает 10-ю позицию и пересчитывает итог', () => {
    const expectedTotal = 13_178_600 + DEMO_PENDING_MATCH.unitPriceKopecks * 4;

    for (const id of ['offer_ready', 'in_progress', 'completed'] as const) {
      const view = buildOrderView(baseOrder, id);
      const item = view.order.items.find((entry) => entry.id === 10);

      expect(view.summary.matchedCount).toBe(10);
      expect(view.summary.pendingCount).toBe(0);
      expect(view.order.totalKopecks).toBe(expectedTotal);
      expect(view.invoiceUrl).toBe('/materials/invoice-demo-full.pdf');
      expect(item).toMatchObject({
        status: 'matched',
        isDemoMatch: true,
        supplierName: DEMO_PENDING_MATCH.supplierName,
        supplierSku: 'DEMO-010',
        unitPriceKopecks: 189_000,
        lineTotalKopecks: 756_000,
        shippingEta: DEMO_PENDING_MATCH.shippingEta,
      });
    }
  });

  it('не мутирует исходную заявку', () => {
    buildOrderView(baseOrder, 'completed');
    expect(baseOrder.items[9]?.status).toBe('pending');
    expect(baseOrder.totalKopecks).toBe(13_178_600);
    expect(baseOrder.items.filter((item) => item.isDemoMatch)).toHaveLength(0);
  });

  it('отклоняет неизвестное состояние', () => {
    expect(() => buildOrderView(baseOrder, 'broken' as ScenarioId)).toThrowError(OrderDataError);
  });
});

describe('scenario metadata', () => {
  it('содержит все состояния в ожидаемом порядке и только корректные id', () => {
    expect(SCENARIO_IDS).toEqual(['sourcing', 'offer_ready', 'in_progress', 'completed']);
    expect(Object.keys(DEMO_SCENARIOS)).toHaveLength(4);
    expect(isScenarioId('offer_ready')).toBe(true);
    expect(isScenarioId('unknown')).toBe(false);
    expect(isScenarioId(null)).toBe(false);
  });

  it('возвращает шаги обработки и оплаты', () => {
    expect(getProcessingStep('sourcing').label).toBe('Подбор товаров');
    expect(getProcessingStepIndex('sourcing')).toBe(1);
    expect(getProcessingStepIndex('completed')).toBe(4);
    expect(getPaymentStep('paid').label).toBe('Оплачен');
  });
});

describe('getScenarioCopy', () => {
  it('в подборе помечает итог и счёт как предварительные', () => {
    const copy = getScenarioCopy(buildOrderView(baseOrder, 'sourcing'));

    expect(copy.processingTitle).toBe('Идёт подбор товаров');
    expect(copy.actionRequired).toBe(false);
    expect(copy.totalBadge).toBe('Предварительно');
    expect(copy.totalTone).toBe('amber');
    expect(copy.totalNote).toContain('Тройник DN160/110 45°');
    expect(copy.totalNote).toContain('не входит в сумму');
    expect(copy.invoiceCaption).toContain('Предварительный счёт');
    expect(copy.paymentLabel).toBe('Ожидает оплаты');
  });

  it('в готовом предложении требует действие покупателя', () => {
    const copy = getScenarioCopy(buildOrderView(baseOrder, 'offer_ready'));

    expect(copy.processingTitle).toBe('Предложение готово');
    expect(copy.actionRequired).toBe(true);
    expect(copy.actionBadge).toBe('Нужно ваше действие');
    expect(copy.totalBadge).toBe('Зафиксирован');
    expect(copy.totalTone).toBe('green');
    expect(copy.totalCaption).toContain('все оценены');
    expect(copy.paymentLabel).toBe('Ожидает оплаты');
  });

  it('в работе и завершённой заявке показывает оплату', () => {
    const inProgress = getScenarioCopy(buildOrderView(baseOrder, 'in_progress'));
    expect(inProgress.processingTitle).toBe('Заказ оплачен и в работе');
    expect(inProgress.actionRequired).toBe(false);
    expect(inProgress.paymentLabel).toBe('Оплачен');
    expect(inProgress.paymentTone).toBe('green');
    expect(inProgress.totalBadge).toBe('Оплачено');

    const completed = getScenarioCopy(buildOrderView(baseOrder, 'completed'));
    expect(completed.processingTitle).toBe('Заявка завершена');
    expect(completed.nextStep).toBe('Дополнительных действий не требуется.');
    expect(completed.paymentLabel).toBe('Оплачен');
  });
});
