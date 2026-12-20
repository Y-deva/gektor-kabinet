import { nextTick } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App.vue';
import orderData from '../src/data/order.json';

const web3Config = {
  enabled: true,
  chainId: 11155111,
  chainName: 'Sepolia',
  standards: ['EIP-1193', 'EIP-712', 'EIP-155'],
  domain: { name: 'HectorProcurement', version: '1' },
  verifyingContract: null,
};

function jsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(data),
  } as Response;
}

function normalized(text: string): string {
  return text.replace(/\u00A0/g, ' ');
}

function mockFetch() {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.pathname : input.url;
    if (url.endsWith('/api/order')) return jsonResponse({ order: orderData });
    if (url.endsWith('/api/web3/config')) return jsonResponse(web3Config);
    return jsonResponse({ detail: 'Not found' }, 404);
  });
}

describe('App', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    vi.stubGlobal('fetch', mockFetch());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('открывается в базовом состоянии и показывает учебную заявку', async () => {
    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.get('h1').text()).toContain('853933');
    expect(normalized(wrapper.get('.total-value').text())).toBe('131 786 ₽');
    expect(wrapper.findAll('.item-card')).toHaveLength(10);
    expect(wrapper.findAll('.item-card.is-pending')).toHaveLength(1);
    expect(wrapper.text()).toContain('Тройник DN160/110 45°');
    expect(wrapper.text()).toContain('Предварительный счёт');
    expect(wrapper.text()).toContain('Действий не требуется');

    const download = wrapper.get('.payment-btn');
    expect(download.attributes('href')).toBe('/materials/invoice-demo.pdf');
    expect(download.attributes('download')).toBe('invoice-demo.pdf');
    expect(wrapper.findAll('.demo-tab')).toHaveLength(4);
    expect(wrapper.get('.demo-tab[aria-pressed="true"]').text()).toBe('Подбор товаров');
    expect(wrapper.find('#web3').exists()).toBe(true);
  });

  it('переключает состояние, пересчитывает итог и обновляет URL', async () => {
    const wrapper = mount(App);
    await flushPromises();
    const offerTab = wrapper
      .findAll('.demo-tab')
      .find((tab) => tab.text() === 'Предложение готово');
    if (!offerTab) throw new Error('Нет кнопки состояния');

    await offerTab.trigger('click');
    await nextTick();

    expect(wrapper.get('.demo-tab[aria-pressed="true"]').text()).toBe('Предложение готово');
    expect(normalized(wrapper.get('.total-value').text())).toBe('139 346 ₽');
    expect(wrapper.findAll('.item-card.is-pending')).toHaveLength(0);
    expect(wrapper.text()).toContain('Нужно ваше действие');
    expect(wrapper.text()).toContain('Демо-подбор');
    expect(wrapper.get('.payment-btn').attributes('href')).toBe('/materials/invoice-demo-full.pdf');
    expect(wrapper.get('.payment-btn').attributes('download')).toBe('invoice-demo-full.pdf');
    expect(window.location.search).toBe('?state=offer_ready');
  });

  it('открывает состояние из query-параметра', async () => {
    window.history.replaceState(null, '', '/?state=completed');
    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.get('.demo-tab[aria-pressed="true"]').text()).toBe('Завершена');
    expect(wrapper.text()).toContain('Заявка завершена');
    expect(normalized(wrapper.get('.total-value').text())).toBe('139 346 ₽');
    expect(wrapper.text()).toContain('Заявка закрыта');
  });

  it('игнорирует неизвестное состояние в URL', async () => {
    window.history.replaceState(null, '', '/?state=%3Cscript%3E');
    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.get('.demo-tab[aria-pressed="true"]').text()).toBe('Подбор товаров');
    expect(normalized(wrapper.get('.total-value').text())).toBe('131 786 ₽');
  });

  it('показывает ошибку загрузки и умеет повторить запрос', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(async () => jsonResponse({ order: orderData }))
      .mockImplementation(async () => jsonResponse(web3Config));
    vi.stubGlobal('fetch', fetchMock);
    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.text()).toContain('Не удалось загрузить заявку');
    expect(wrapper.text()).toContain('Не удалось связаться с сервером');

    await wrapper.get('.state-card button').trigger('click');
    await flushPromises();
    expect(normalized(wrapper.get('.total-value').text())).toBe('131 786 ₽');
  });
});
