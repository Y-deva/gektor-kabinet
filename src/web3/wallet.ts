import type { PaymentTypedData } from '../api/client';

const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const SIGNATURE_PATTERN = /^0x[0-9a-fA-F]{130}$/;
const SEPOLIA_CHAIN_ID = 11155111;

export interface Eip1193Provider {
  request(args: { method: string; params?: unknown[] | Record<string, unknown> }): Promise<unknown>;
  on?(event: string, handler: (...args: unknown[]) => void): void;
  removeListener?(event: string, handler: (...args: unknown[]) => void): void;
}

declare global {
  interface Window {
    ethereum?: Eip1193Provider;
  }
}

export class WalletError extends Error {
  code: number | undefined;

  constructor(message: string, code?: number) {
    super(message);
    this.name = 'WalletError';
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorCode(error: unknown): number | undefined {
  if (isRecord(error) && typeof error.code === 'number') {
    return error.code;
  }
  if (error instanceof WalletError) {
    return error.code;
  }
  return undefined;
}

function parseChainId(raw: unknown): number {
  if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw > 0) {
    return raw;
  }
  if (typeof raw === 'string' && /^0x[0-9a-fA-F]+$/.test(raw)) {
    const parsed = Number.parseInt(raw, 16);
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }
  throw new WalletError('Кошелёк вернул некорректный chainId');
}

export function getProvider(): Eip1193Provider {
  const provider = typeof window === 'undefined' ? undefined : window.ethereum;
  if (!provider || typeof provider.request !== 'function') {
    throw new WalletError(
      'Web3-кошелёк не обнаружен. Откройте страницу в браузере с MetaMask или другим EIP-1193 кошельком.',
    );
  }
  return provider;
}

export async function connectWallet(
  provider: Eip1193Provider = getProvider(),
): Promise<{ address: string; chainId: number }> {
  let accounts: unknown;
  try {
    accounts = await provider.request({ method: 'eth_requestAccounts' });
  } catch (cause) {
    const code = errorCode(cause);
    if (code === 4001) {
      throw new WalletError('Подключение кошелька отклонено', code);
    }
    throw new WalletError('Не удалось подключить кошелёк', code);
  }
  if (!Array.isArray(accounts) || accounts.length === 0) {
    throw new WalletError('В кошельке нет доступных аккаунтов');
  }
  const address = accounts[0];
  if (typeof address !== 'string' || !ADDRESS_PATTERN.test(address)) {
    throw new WalletError('Кошелёк вернул некорректный адрес');
  }
  const rawChainId = await provider.request({ method: 'eth_chainId' });
  return { address, chainId: parseChainId(rawChainId) };
}

export async function ensureChain(
  provider: Eip1193Provider,
  requiredChainId: number,
): Promise<void> {
  if (!Number.isSafeInteger(requiredChainId) || requiredChainId <= 0) {
    throw new WalletError('Некорректная сеть для оплаты');
  }
  const currentChainId = parseChainId(await provider.request({ method: 'eth_chainId' }));
  if (currentChainId === requiredChainId) {
    return;
  }
  const chainIdHex = `0x${requiredChainId.toString(16)}`;
  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: chainIdHex }],
    });
  } catch (cause) {
    const code = errorCode(cause);
    if (code === 4902 && requiredChainId === SEPOLIA_CHAIN_ID) {
      try {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: chainIdHex,
              chainName: 'Sepolia',
              nativeCurrency: { name: 'Sepolia ETH', symbol: 'SepoliaETH', decimals: 18 },
              rpcUrls: ['https://rpc.sepolia.org'],
              blockExplorerUrls: ['https://sepolia.etherscan.io'],
            },
          ],
        });
      } catch (addError) {
        const addCode = errorCode(addError);
        if (addCode === 4001) {
          throw new WalletError('Добавление сети Sepolia отклонено', addCode);
        }
        throw new WalletError('Не удалось добавить сеть Sepolia в кошелёк', addCode);
      }
    } else if (code === 4001) {
      throw new WalletError('Переключение сети отклонено в кошельке', code);
    } else {
      throw new WalletError('Не удалось переключить сеть кошелька', code);
    }
  }
  const afterChainId = parseChainId(await provider.request({ method: 'eth_chainId' }));
  if (afterChainId !== requiredChainId) {
    throw new WalletError('Кошелёк остался в другой сети');
  }
}

export async function signPaymentTypedData(
  provider: Eip1193Provider,
  address: string,
  typedData: PaymentTypedData,
): Promise<string> {
  let signature: unknown;
  try {
    signature = await provider.request({
      method: 'eth_signTypedData_v4',
      params: [address, JSON.stringify(typedData)],
    });
  } catch (cause) {
    const code = errorCode(cause);
    if (code === 4001) {
      throw new WalletError('Подпись платежа отклонена в кошельке', code);
    }
    throw new WalletError('Кошелёк не смог подписать платёж', code);
  }
  if (typeof signature !== 'string' || !SIGNATURE_PATTERN.test(signature)) {
    throw new WalletError('Кошелёк вернул некорректную подпись');
  }
  return signature;
}
