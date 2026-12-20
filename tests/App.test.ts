import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../src/App.vue';

function normalized(text: string): string {
  return text.replace(/\u00A0/g, ' ');
}

describe('App', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('открывается в базовом состоянии и показывает учебную заявку', () => {
    const wrapper = mount(App);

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
  });

  it('переключает состояние, пересчитывает итог и обновляет URL', async () => {
    const wrapper = mount(App);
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

  it('открывает состояние из query-параметра', () => {
    window.history.replaceState(null, '', '/?state=completed');
    const wrapper = mount(App);

    expect(wrapper.get('.demo-tab[aria-pressed="true"]').text()).toBe('Завершена');
    expect(wrapper.text()).toContain('Заявка завершена');
    expect(normalized(wrapper.get('.total-value').text())).toBe('139 346 ₽');
    expect(wrapper.text()).toContain('Заявка закрыта');
  });

  it('игнорирует неизвестное состояние в URL', () => {
    window.history.replaceState(null, '', '/?state=%3Cscript%3E');
    const wrapper = mount(App);

    expect(wrapper.get('.demo-tab[aria-pressed="true"]').text()).toBe('Подбор товаров');
    expect(normalized(wrapper.get('.total-value').text())).toBe('131 786 ₽');
  });
});
