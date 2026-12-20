export type OrderItemStatus = 'matched' | 'pending';

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: OrderItemStatus;
  /** True only for the demo overlay that prices the pending line in demo states. */
  isDemoMatch: boolean;
}

export interface BuyerRequisites {
  name: string;
  inn: string;
  kpp: string;
  address: string;
  email: string;
  isFictional: boolean;
  note: string;
}

export interface InvoiceDocument {
  number: string;
  filename: string;
  url: string;
  isTraining: boolean;
  note: string;
}

export interface Order {
  number: string;
  paymentStatus: string;
  processedCount: number;
  totalCount: number;
  currency: string;
  totalKopecks: number;
  payer: BuyerRequisites;
  invoice: InvoiceDocument;
  items: OrderItem[];
  processingNote: string;
}

export interface OrderSummary {
  totalCount: number;
  matchedCount: number;
  pendingCount: number;
  matchedTotalKopecks: number;
  matchedItems: OrderItem[];
  pendingItems: OrderItem[];
}

export type ProcessingStatus =
  'received' | 'sourcing' | 'offer_ready' | 'in_progress' | 'completed';

export type PaymentStatus = 'not_invoiced' | 'awaiting_payment' | 'paid';

export type ScenarioId = 'sourcing' | 'offer_ready' | 'in_progress' | 'completed';
