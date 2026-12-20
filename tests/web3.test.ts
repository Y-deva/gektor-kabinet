import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Web3PaymentCard from '../src/components/Web3PaymentCard.vue';
import orderData from '../src/data/order.json';
import { parseOrder } from '../src/domain/order';
import { buildOrderView } from '../src/domain/view';
import {
  WalletError,
  connectWallet,
  ensureChain,
  signPaymentTypedData,
  type Eip1193Provider,
} from '../src/web3/wallet';

const ACCOUNT = '0x1111111111111111111111111111111111111111';
const SIGNATURE = `0x${'ab'.repeat(65)}`;
const TYPED_DATA = {
  types: {
    EIP712Domain: [
      { name: 'name', type: 'string' },
      { name: 'version', type: 'string' },
      { name: 'chainId', type: 'uint256' },
    ],
    PaymentAuthorization: [
      { name: 'intentId', type: 'string' },
      { name: 'orderNumber', type: 'string' },
      { name: 'amountKopecks', type: 'uint256' },
      { name: 'currency', type: 'string' },
      { name: 'nonce', type: 'bytes32' },
      { name: 'expiresAt', type: 'uint256' },
    ],
  },
  primaryType: 'PaymentAuthorization',
  domain: { name: 'HectorProcurement', version: '1', chainId: 11155111 },
  message: {
    intentId: 'intent-1',
    orderNumber: '853933',
    amountKopecks: '13934600',
    currency: 'RUB',
    nonce: `0x${'00'.repeat(32)}`,
    expiresAt: '2000000000',
  },
};

function baseOrder() {
  return parseOrder(orderData);
}

function jsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(data),
  } as Response;
}

describe('web3 wallet helpers', () => {
  it('подключает EIP-1193 кошелёк и читает chainId', async () => {
    const provider: Eip1193Provider = {
      request: vi.fn(async ({ method }) => {
        if (method === 'eth_requestAccounts') return [ACCOUNT];
        if (method === 'eth_chainId') return '0xaa36a7';
        throw new Error(`unexpected ${method}`);
      }),
    };
    await expect(connectWallet(provider)).resolves.toEqual({
      address: ACCOUNT,
      chainId: 11155111,
    });
  });

  it('переключает сеть и добавляет Sepolia при ошибке 4902', async () => {
    let added = false;
    const provider: Eip1193Provider = {
      request: vi.fn(async ({ method }) => {
        if (method === 'eth_chainId') return added ? '0xaa36a7' : '0x1';
        if (method === 'wallet_switchEthereumChain') {
          const error = new Error('unknown chain') as Error & { code: number };
          error.code = 4902;
          throw error;
        }
        if (method === 'wallet_addEthereumChain') {
          added = true;
          return null;
        }
        throw new Error(`unexpected ${method}`);
      }),
    };
    await ensureChain(provider, 11155111);
    expect(added).toBe(true);
  });

  it('подписывает EIP-712 typed data и отклоняет плохую подпись', async () => {
    const provider: Eip1193Provider = {
      request: vi.fn(async () => SIGNATURE),
    };
    await expect(signPaymentTypedData(provider, ACCOUNT, TYPED_DATA)).resolves.toBe(SIGNATURE);

    const badProvider: Eip1193Provider = {
      request: vi.fn(async () => '0x1234'),
    };
    await expect(signPaymentTypedData(badProvider, ACCOUNT, TYPED_DATA)).rejects.toBeInstanceOf(
      WalletError,
    );
  });
});

describe('Web3PaymentCard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete window.ethereum;
  });

  it('проводит оплату через intent, подпись и подтверждение', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
      if (url.endsWith('/api/web3/config')) {
        return jsonResponse({
          enabled: true,
          chainId: 11155111,
          chainName: 'Sepolia',
          standards: ['EIP-1193', 'EIP-712', 'EIP-155'],
          domain: { name: 'HectorProcurement', version: '1' },
          verifyingContract: null,
        });
      }
      if (url.endsWith('/api/payments/intents')) {
        return jsonResponse({
          id: 'intent-1',
          status: 'pending',
          scenario: 'offer_ready',
          orderNumber: '853933',
          amountKopecks: 13934600,
          currency: 'RUB',
          chainId: 11155111,
          chainName: 'Sepolia',
          expiresAt: 2000000000,
          createdAt: 1900000000,
          typedData: TYPED_DATA,
        });
      }
      if (url.endsWith('/api/payments/intents/intent-1/confirm')) {
        return jsonResponse({
          id: 'intent-1',
          status: 'authorized',
          scenario: 'offer_ready',
          orderNumber: '853933',
          amountKopecks: 13934600,
          currency: 'RUB',
          chainId: 11155111,
          expiresAt: 2000000000,
          createdAt: 1900000000,
          signerAddress: ACCOUNT,
          signedAt: 1900000010,
        });
      }
      return jsonResponse({ detail: 'Not found' }, 404);
    });
    vi.stubGlobal('fetch', fetchMock);
    window.ethereum = {
      request: vi.fn(async ({ method }) => {
        if (method === 'eth_requestAccounts') return [ACCOUNT];
        if (method === 'eth_chainId') return '0xaa36a7';
        if (method === 'eth_signTypedData_v4') return SIGNATURE;
        throw new Error(`unexpected ${method}`);
      }),
    };
    const view = buildOrderView(baseOrder(), 'offer_ready');
    const wrapper = mount(Web3PaymentCard, { props: { view } });
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());

    await wrapper.get('.web3-pay-btn').trigger('click');
    await vi.waitFor(() => expect(wrapper.emitted('paid')).toBeTruthy());
    expect(wrapper.text()).toContain('Платёж подтверждён подписью');
    expect(window.ethereum.request).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'eth_signTypedData_v4' }),
    );
  });
});
