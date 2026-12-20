import type { PaymentStatus, ProcessingStatus, ScenarioId } from './types';

export interface DemoScenario {
  id: ScenarioId;
  label: string;
  shortHint: string;
  processing: ProcessingStatus;
  payment: PaymentStatus;
  /** Temporarily prices the pending line so the demo can show the next states. */
  demoMatchPending: boolean;
  invoiceUrl: string;
  invoiceFilename: string;
  requiresAction: boolean;
}

export interface ProcessingStep {
  id: ProcessingStatus;
  label: string;
  hint: string;
}

export const PROCESSING_STEPS: readonly ProcessingStep[] = [
  { id: 'received', label: 'Заявка получена', hint: 'Состав заявки зафиксирован' },
  { id: 'sourcing', label: 'Подбор товаров', hint: 'Подбираем поставщиков, цены и сроки' },
  { id: 'offer_ready', label: 'Предложение готово', hint: 'Все позиции оценены' },
  { id: 'in_progress', label: 'Заказ в работе', hint: 'Оплачен и передан в отгрузку' },
  { id: 'completed', label: 'Завершена', hint: 'Позиции обработаны и отгружены' },
];

export const PAYMENT_STEPS: readonly { id: PaymentStatus; label: string }[] = [
  { id: 'not_invoiced', label: 'Счёт не выставлен' },
  { id: 'awaiting_payment', label: 'Ожидает оплаты' },
  { id: 'paid', label: 'Оплачен' },
];

export const SCENARIO_IDS: readonly ScenarioId[] = [
  'sourcing',
  'offer_ready',
  'in_progress',
  'completed',
];

export const DEMO_SCENARIOS: Record<ScenarioId, DemoScenario> = {
  sourcing: {
    id: 'sourcing',
    label: 'Подбор товаров',
    shortHint: '9 из 10 позиций оценены',
    processing: 'sourcing',
    payment: 'awaiting_payment',
    demoMatchPending: false,
    invoiceUrl: '/materials/invoice-demo.pdf',
    invoiceFilename: 'invoice-demo.pdf',
    requiresAction: false,
  },
  offer_ready: {
    id: 'offer_ready',
    label: 'Предложение готово',
    shortHint: 'Все 10 позиций оценены',
    processing: 'offer_ready',
    payment: 'awaiting_payment',
    demoMatchPending: true,
    invoiceUrl: '/materials/invoice-demo-full.pdf',
    invoiceFilename: 'invoice-demo-full.pdf',
    requiresAction: true,
  },
  in_progress: {
    id: 'in_progress',
    label: 'Оплачено, в работе',
    shortHint: 'Оплата получена, готовим отгрузку',
    processing: 'in_progress',
    payment: 'paid',
    demoMatchPending: true,
    invoiceUrl: '/materials/invoice-demo-full.pdf',
    invoiceFilename: 'invoice-demo-full.pdf',
    requiresAction: false,
  },
  completed: {
    id: 'completed',
    label: 'Завершена',
    shortHint: 'Все позиции отгружены',
    processing: 'completed',
    payment: 'paid',
    demoMatchPending: true,
    invoiceUrl: '/materials/invoice-demo-full.pdf',
    invoiceFilename: 'invoice-demo-full.pdf',
    requiresAction: false,
  },
};

export function isScenarioId(value: string | null): value is ScenarioId {
  return value !== null && (SCENARIO_IDS as readonly string[]).includes(value);
}

export function getProcessingStep(status: ProcessingStatus): ProcessingStep {
  const step = PROCESSING_STEPS.find((item) => item.id === status);
  if (!step) {
    throw new Error(`Неизвестный статус обработки: ${String(status)}`);
  }
  return step;
}

export function getProcessingStepIndex(status: ProcessingStatus): number {
  return PROCESSING_STEPS.findIndex((item) => item.id === status);
}

export function getPaymentStep(status: PaymentStatus): { id: PaymentStatus; label: string } {
  const step = PAYMENT_STEPS.find((item) => item.id === status);
  if (!step) {
    throw new Error(`Неизвестный статус оплаты: ${String(status)}`);
  }
  return step;
}
