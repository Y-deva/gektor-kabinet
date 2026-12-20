import { parseOrder } from '../domain/order';
import type { Order, ScenarioId } from '../domain/types';

const REQUEST_TIMEOUT_MS = 15_000;
const PAYMENT_STATUSES = new Set(['pending', 'authorized']);

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface Eip712TypeProperty {
  name: string;
  type: string;
}

export interface PaymentTypedData {
  types: Record<string, Eip712TypeProperty[]>;
  primaryType: string;
  domain: {
    name: string;
    version: string;
    chainId: number;
  };
  message: {
    intentId: string;
    orderNumber: string;
    amountKopecks: string;
    currency: string;
    nonce: string;
    expiresAt: string;
  };
}

export interface PaymentIntent {
  id: string;
  status: string;
  scenario: ScenarioId;
  orderNumber: string;
  amountKopecks: number;
  currency: string;
  chainId: number;
  chainName: string;
  expiresAt: number;
  createdAt: number;
  typedData: PaymentTypedData;
}

export interface PaymentRecord {
  id: string;
  status: string;
  scenario: ScenarioId;
  orderNumber: string;
  amountKopecks: number;
  currency: string;
  chainId: number;
  expiresAt: number;
  createdAt: number;
  signerAddress: string | null;
  signedAt: number | null;
}

export interface Web3Config {
  enabled: boolean;
  chainId: number;
  chainName: string;
  standards: string[];
  domain: {
    name: string;
    version: string;
  };
  verifyingContract: null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(source: Record<string, unknown>, key: string): string {
  const value = source[key];
  if (typeof value !== 'string') {
    throw new ApiError('Сервер вернул некорректный ответ', 502);
  }
  return value;
}

function readNumber(source: Record<string, unknown>, key: string): number {
  const value = source[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ApiError('Сервер вернул некорректный ответ', 502);
  }
  return value;
}

function readScenario(source: Record<string, unknown>): ScenarioId {
  const value = source.scenario;
  if (
    value !== 'sourcing' &&
    value !== 'offer_ready' &&
    value !== 'in_progress' &&
    value !== 'completed'
  ) {
    throw new ApiError('Сервер вернул некорректный сценарий', 502);
  }
  return value;
}

async function request<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === 'AbortError') {
      throw new ApiError('Сервер не ответил вовремя', 0);
    }
    throw new ApiError('Не удалось связаться с сервером', 0);
  } finally {
    globalThis.clearTimeout(timer);
  }

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const detail =
      isRecord(payload) && typeof payload.detail === 'string' ? payload.detail : 'Ошибка сервера';
    throw new ApiError(detail, response.status);
  }
  if (!isRecord(payload)) {
    throw new ApiError('Сервер вернул некорректный ответ', response.status);
  }
  return payload as T;
}

export async function fetchOrder(): Promise<Order> {
  const payload = await request<Record<string, unknown>>('/api/order');
  if (!('order' in payload)) {
    throw new ApiError('Сервер не вернул заявку', 502);
  }
  try {
    return parseOrder(payload.order);
  } catch {
    throw new ApiError('Сервер вернул некорректные данные заявки', 502);
  }
}

function parseTypedData(raw: unknown): PaymentTypedData {
  if (!isRecord(raw) || !isRecord(raw.domain) || !isRecord(raw.message) || !isRecord(raw.types)) {
    throw new ApiError('Сервер вернул некорректные данные для подписи', 502);
  }
  const domain = raw.domain;
  const message = raw.message;
  const types: Record<string, Eip712TypeProperty[]> = {};
  for (const [typeName, properties] of Object.entries(raw.types)) {
    if (!Array.isArray(properties)) {
      throw new ApiError('Сервер вернул некорректные типы EIP-712', 502);
    }
    types[typeName] = properties.map((property) => {
      if (
        !isRecord(property) ||
        typeof property.name !== 'string' ||
        typeof property.type !== 'string'
      ) {
        throw new ApiError('Сервер вернул некорректные типы EIP-712', 502);
      }
      return { name: property.name, type: property.type };
    });
  }
  return {
    types,
    primaryType: readString(raw, 'primaryType'),
    domain: {
      name: readString(domain, 'name'),
      version: readString(domain, 'version'),
      chainId: readNumber(domain, 'chainId'),
    },
    message: {
      intentId: readString(message, 'intentId'),
      orderNumber: readString(message, 'orderNumber'),
      amountKopecks: readString(message, 'amountKopecks'),
      currency: readString(message, 'currency'),
      nonce: readString(message, 'nonce'),
      expiresAt: readString(message, 'expiresAt'),
    },
  };
}

export async function createPaymentIntent(scenario: ScenarioId): Promise<PaymentIntent> {
  const payload = await request<Record<string, unknown>>('/api/payments/intents', {
    method: 'POST',
    body: { scenario },
  });
  const typedData = parseTypedData(payload.typedData);
  const chainId = readNumber(payload, 'chainId');
  if (typedData.domain.chainId !== chainId || typedData.primaryType !== 'PaymentAuthorization') {
    throw new ApiError('Сервер вернул некорректную структуру подписи', 502);
  }
  return {
    id: readString(payload, 'id'),
    status: readString(payload, 'status'),
    scenario: readScenario(payload),
    orderNumber: readString(payload, 'orderNumber'),
    amountKopecks: readNumber(payload, 'amountKopecks'),
    currency: readString(payload, 'currency'),
    chainId,
    chainName: readString(payload, 'chainName'),
    expiresAt: readNumber(payload, 'expiresAt'),
    createdAt: readNumber(payload, 'createdAt'),
    typedData,
  };
}

function parsePaymentRecord(payload: Record<string, unknown>): PaymentRecord {
  const status = readString(payload, 'status');
  if (!PAYMENT_STATUSES.has(status)) {
    throw new ApiError('Сервер вернул неизвестный статус платежа', 502);
  }
  const signerAddress = payload.signerAddress;
  const signedAt = payload.signedAt;
  if (signerAddress !== null && typeof signerAddress !== 'string') {
    throw new ApiError('Сервер вернул некорректный адрес подписанта', 502);
  }
  if (signedAt !== null && typeof signedAt !== 'number') {
    throw new ApiError('Сервер вернул некорректное время подписи', 502);
  }
  return {
    id: readString(payload, 'id'),
    status,
    scenario: readScenario(payload),
    orderNumber: readString(payload, 'orderNumber'),
    amountKopecks: readNumber(payload, 'amountKopecks'),
    currency: readString(payload, 'currency'),
    chainId: readNumber(payload, 'chainId'),
    expiresAt: readNumber(payload, 'expiresAt'),
    createdAt: readNumber(payload, 'createdAt'),
    signerAddress,
    signedAt,
  };
}

export async function confirmPaymentIntent(
  intentId: string,
  address: string,
  signature: string,
): Promise<PaymentRecord> {
  const payload = await request<Record<string, unknown>>(
    `/api/payments/intents/${encodeURIComponent(intentId)}/confirm`,
    { method: 'POST', body: { address, signature } },
  );
  return parsePaymentRecord(payload);
}

export async function fetchWeb3Config(): Promise<Web3Config> {
  const payload = await request<Record<string, unknown>>('/api/web3/config');
  const enabled = payload.enabled;
  if (typeof enabled !== 'boolean') {
    throw new ApiError('Сервер вернул некорректную конфигурацию Web3', 502);
  }
  const domain = payload.domain;
  const standards = payload.standards;
  if (
    !isRecord(domain) ||
    !Array.isArray(standards) ||
    !standards.every((item) => typeof item === 'string')
  ) {
    throw new ApiError('Сервер вернул некорректную конфигурацию Web3', 502);
  }
  if (payload.verifyingContract !== null) {
    throw new ApiError('Сервер вернул некорректную конфигурацию Web3', 502);
  }
  return {
    enabled,
    chainId: readNumber(payload, 'chainId'),
    chainName: readString(payload, 'chainName'),
    standards,
    domain: {
      name: readString(domain, 'name'),
      version: readString(domain, 'version'),
    },
    verifyingContract: null,
  };
}
