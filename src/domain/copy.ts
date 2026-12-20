import type { OrderView } from './view';
import { DEMO_PENDING_MATCH } from './view';
import { formatMoney, formatQuantity } from './money';
import type { ProcessingStatus } from './types';

export type Tone = 'amber' | 'green' | 'neutral' | 'attention';

export interface ScenarioCopy {
  processingTitle: string;
  processingSummary: string;
  statusDetail: string;
  nextStep: string;
  actionRequired: boolean;
  actionBadge: string;
  actionText: string;
  totalLabel: string;
  totalBadge: string;
  totalTone: Tone;
  totalCaption: string;
  totalNote: string;
  invoiceLabel: string;
  invoiceCaption: string;
  paymentLabel: string;
  paymentTone: Tone;
  paymentNote: string;
  itemsTotalLabel: string;
  itemsTotalNote: string;
}

function describePending(view: OrderView): string {
  return view.summary.pendingItems
    .map((item) => `№${item.id} «${item.clientName}» (${formatQuantity(item.quantity, item.unit)})`)
    .join(', ');
}

function pendingWord(count: number): string {
  return count === 1 ? 'ожидает подбора' : 'ожидают подбора';
}

function baseCopy(view: OrderView, status: ProcessingStatus): ScenarioCopy {
  const { matchedCount, pendingCount, totalCount } = view.summary;
  const pending = describePending(view);
  const pendingNumbers = view.summary.pendingItems.map((item) => `№${item.id}`).join(', ');
  const invoiceNumber = view.order.invoice.number;

  switch (status) {
    case 'received':
      if (pendingCount === 0) {
        throw new Error('Расчёт текста для состояния без ожидающих позиций невозможен');
      }
      return {
        processingTitle: 'Заявка получена',
        processingSummary:
          'Заявка зарегистрирована. Менеджер приступает к подбору товаров поставщиков.',
        statusDetail: `В заявке ${totalCount} позиций. Подбор ещё не начат.`,
        nextStep: 'Подберём товары поставщиков, зафиксируем цены и сроки отгрузки.',
        actionRequired: false,
        actionBadge: 'Действий не требуется',
        actionText: 'Мы сообщим, когда появятся первые цены и сроки.',
        totalLabel: 'Итог по подобранным позициям',
        totalBadge: 'Ожидает подбора',
        totalTone: 'neutral',
        totalCaption: `0 из ${totalCount} позиций · ${totalCount} ${pendingWord(totalCount)}`,
        totalNote: 'Позиции ещё не оценены — итог появится после подбора товаров.',
        invoiceLabel: 'Скачать счёт PDF',
        invoiceCaption: `Счёт · ${invoiceNumber}`,
        paymentLabel: 'Счёт не выставлен',
        paymentTone: 'neutral',
        paymentNote: 'Счёт появится после подбора товаров.',
        itemsTotalLabel: 'Итого по подобранным позициям',
        itemsTotalNote: `В расчёт включены ${matchedCount} из ${totalCount} позиций.`,
      };

    case 'sourcing':
      if (pendingCount === 0) {
        throw new Error('Расчёт текста для состояния без ожидающих позиций невозможен');
      }
      return {
        processingTitle: 'Идёт подбор товаров',
        processingSummary:
          'Подбираем товары поставщиков, фиксируем цены и сроки отгрузки. Покупателю пока ничего делать не нужно.',
        statusDetail: `Подобрано ${matchedCount} из ${totalCount} позиций. Позиция ${pendingNumbers} ещё в работе — итог и счёт предварительные.`,
        nextStep:
          'Когда все позиции будут оценены, итог зафиксируется, а счёт станет финальным. Мы сообщим вам об этом.',
        actionRequired: false,
        actionBadge: 'Действий не требуется',
        actionText:
          'Можно заранее скачать предварительный счёт — после подбора оставшихся позиций он будет пересчитан.',
        totalLabel: 'Итог по подобранным позициям',
        totalBadge: 'Предварительно',
        totalTone: 'amber',
        totalCaption: `${matchedCount} из ${totalCount} позиций · ${pendingCount} ${pendingWord(pendingCount)}`,
        totalNote: `Позиция ${pending} ещё подбирается и не входит в сумму. После подбора итог и счёт будут пересчитаны — мы сообщим об этом.`,
        invoiceLabel: 'Скачать счёт PDF',
        invoiceCaption: `Предварительный счёт · ${invoiceNumber}`,
        paymentLabel: 'Ожидает оплаты',
        paymentTone: 'amber',
        paymentNote: `Счёт сформирован по ${matchedCount} подобранным позициям. Он предварительный: после подбора оставшихся позиций сумма будет пересчитана.`,
        itemsTotalLabel: 'Итого по подобранным позициям',
        itemsTotalNote: `В расчёт включены ${matchedCount} из ${totalCount} позиций. Позиция ${pendingNumbers} ожидает подбора и в итог не входит.`,
      };

    case 'offer_ready':
      return {
        processingTitle: 'Предложение готово',
        processingSummary:
          'Все позиции оценены, итог зафиксирован. Проверьте предложение и оплатите счёт.',
        statusDetail: `Все ${totalCount} позиций оценены. Счёт готов к оплате.`,
        nextStep:
          'После оплаты заказ перейдёт в работу: передадим его поставщикам и начнём отгрузку.',
        actionRequired: true,
        actionBadge: 'Нужно ваше действие',
        actionText:
          'Сверьте состав, сроки и сумму, затем оплатите счёт. После оплаты заказ перейдёт в работу.',
        totalLabel: 'Итог заявки',
        totalBadge: 'Зафиксирован',
        totalTone: 'green',
        totalCaption: `${totalCount} из ${totalCount} позиций · все оценены`,
        totalNote: `В итог включены все ${totalCount} позиций. Сумма зафиксирована в счёте ${invoiceNumber}.`,
        invoiceLabel: 'Скачать счёт PDF',
        invoiceCaption: `Счёт к оплате · ${invoiceNumber}`,
        paymentLabel: 'Ожидает оплаты',
        paymentTone: 'amber',
        paymentNote: `Счёт финальный: включены все ${totalCount} позиций. Оплата переведёт заявку в работу.`,
        itemsTotalLabel: 'Итого по заявке',
        itemsTotalNote: `В расчёт включены все ${totalCount} позиций.`,
      };

    case 'in_progress':
      return {
        processingTitle: 'Заказ оплачен и в работе',
        processingSummary: 'Оплата получена. Передаём заказ поставщикам и готовим отгрузку.',
        statusDetail: `Оплата получена. Отгрузим позиции в сроки, указанные в заявке.`,
        nextStep: 'Отгрузим позиции в сроки, указанные в строках заявки, и сообщим об отправке.',
        actionRequired: false,
        actionBadge: 'Действий не требуется',
        actionText: 'Ожидайте отгрузку — сроки по позициям указаны в заявке.',
        totalLabel: 'Итог заявки',
        totalBadge: 'Оплачено',
        totalTone: 'green',
        totalCaption: `Все ${totalCount} позиций оплачены`,
        totalNote: `Оплата получена. Сумма зафиксирована в счёте ${invoiceNumber}.`,
        invoiceLabel: 'Скачать счёт PDF',
        invoiceCaption: `Счёт · ${invoiceNumber}`,
        paymentLabel: 'Оплачен',
        paymentTone: 'green',
        paymentNote: 'Оплата получена. Заказ передан в работу — сроки отгрузки указаны в позициях.',
        itemsTotalLabel: 'Итого по заявке',
        itemsTotalNote: `В расчёт включены все ${totalCount} позиций.`,
      };

    case 'completed':
      return {
        processingTitle: 'Заявка завершена',
        processingSummary: 'Все позиции обработаны и отгружены. Заявка закрыта.',
        statusDetail: `Все ${totalCount} позиций обработаны и отгружены.`,
        nextStep: 'Дополнительных действий не требуется.',
        actionRequired: false,
        actionBadge: 'Заявка закрыта',
        actionText: 'Документы доступны для скачивания в разделе оплаты.',
        totalLabel: 'Итог заявки',
        totalBadge: 'Оплачено',
        totalTone: 'green',
        totalCaption: `Все ${totalCount} позиций отгружены`,
        totalNote: `Оплата получена, заявка закрыта. Сумма зафиксирована в счёте ${invoiceNumber}.`,
        invoiceLabel: 'Скачать счёт PDF',
        invoiceCaption: `Счёт · ${invoiceNumber}`,
        paymentLabel: 'Оплачен',
        paymentTone: 'green',
        paymentNote: 'Оплата получена, заявка закрыта. Документ доступен для скачивания.',
        itemsTotalLabel: 'Итого по заявке',
        itemsTotalNote: `В расчёт включены все ${totalCount} позиций.`,
      };
  }
}

export function getScenarioCopy(view: OrderView): ScenarioCopy {
  return baseCopy(view, view.scenario.processing);
}

export const DEMO_NOTICE = `В состояниях «Предложение готово», «Оплачено, в работе» и «Завершена» позиция №10 условно подобрана за ${formatMoney(DEMO_PENDING_MATCH.unitPriceKopecks)} — чтобы показать, как пересчитываются итог и счёт. В состоянии «Подбор товаров» данные совпадают с учебной заявкой.`;
