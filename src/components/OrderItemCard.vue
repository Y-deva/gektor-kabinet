<script setup lang="ts">
import { computed } from 'vue';
import type { OrderItem } from '../domain/types';
import { formatMoney, formatQuantity, formatShippingEta } from '../domain/money';

const props = defineProps<{
  item: OrderItem;
}>();

const paddedId = computed(() => String(props.item.id).padStart(2, '0'));

const metaText = computed(() => {
  const quantity = formatQuantity(props.item.quantity, props.item.unit);
  if (props.item.status === 'matched') {
    return `${quantity} · Поставщик «${props.item.supplierName}» · Артикул ${props.item.supplierSku}`;
  }
  return `${quantity} · поставщик и артикул подбираются`;
});

const etaText = computed(() => {
  if (props.item.status !== 'matched') {
    return 'Цена и срок появятся после подбора';
  }
  return props.item.shippingEta
    ? formatShippingEta(props.item.shippingEta)
    : 'Срок отгрузки уточняется';
});
</script>

<template>
  <article class="item-card" :class="{ 'is-pending': item.status === 'pending' }">
    <div class="item-number" aria-hidden="true">{{ paddedId }}</div>

    <div class="item-body">
      <div class="item-heading">
        <h3 class="item-name">{{ item.clientName }}</h3>
        <div class="item-badges">
          <span class="badge" :class="item.status === 'matched' ? 'badge--green' : 'badge--amber'">
            {{ item.status === 'matched' ? 'Подобрано' : 'Подбирается' }}
          </span>
          <span
            v-if="item.isDemoMatch"
            class="badge badge--neutral badge--plain demo-tag"
            title="Позиция условно подобрана для демонстрации следующего состояния заявки"
          >
            Демо-подбор
          </span>
        </div>
      </div>

      <p class="item-meta">{{ metaText }}</p>

      <p class="item-eta" :class="{ 'is-pending-eta': item.status === 'pending' }">
        <svg class="eta-icon" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="7.3" />
          <path d="M10 6.3v4l2.6 1.6" />
        </svg>
        <span>{{ etaText }}</span>
      </p>
    </div>

    <div class="item-pricing">
      <template
        v-if="
          item.status === 'matched' &&
          item.unitPriceKopecks !== null &&
          item.lineTotalKopecks !== null
        "
      >
        <span class="item-total">{{ formatMoney(item.lineTotalKopecks) }}</span>
        <span class="item-unit">{{ formatMoney(item.unitPriceKopecks) }} / {{ item.unit }}</span>
      </template>
      <template v-else>
        <span class="item-total is-pending">—</span>
        <span class="item-unit">цена уточняется</span>
      </template>
    </div>
  </article>
</template>

<style scoped>
.item-card {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr) auto;
  gap: 6px 14px;
  padding: 17px 18px;
  border: 1px solid var(--line);
  border-radius: 17px;
  background: var(--surface);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.item-card:hover {
  border-color: var(--line-strong);
  box-shadow: var(--shadow-soft);
}

.item-card.is-pending {
  border-color: var(--amber-line);
  background: linear-gradient(180deg, #fffdf8 0%, #ffffff 100%);
}

.item-number {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: var(--surface-soft);
  color: var(--muted-strong);
  font-size: 12px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.item-card.is-pending .item-number {
  border-color: var(--amber-line);
  background: var(--amber-bg);
  color: var(--amber-ink);
}

.item-body {
  min-width: 0;
}

.item-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 6px 12px;
}

.item-name {
  font-size: 14.5px;
  font-weight: 650;
  line-height: 1.35;
  color: var(--ink-strong);
  overflow-wrap: anywhere;
}

.item-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  flex: 0 0 auto;
}

.demo-tag {
  font-size: 10.5px;
  padding: 4px 8px;
  color: var(--muted);
}

.item-meta {
  margin-top: 5px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.item-eta {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  margin-top: 8px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--brand);
}

.item-eta.is-pending-eta {
  color: var(--amber-ink);
}

.eta-icon {
  width: 14px;
  height: 14px;
  margin-top: 1px;
  flex: 0 0 auto;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.item-pricing {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 3px;
  padding-top: 2px;
  text-align: right;
  white-space: nowrap;
}

.item-total {
  font-size: 15.5px;
  font-weight: 750;
  letter-spacing: -0.015em;
  color: var(--ink-strong);
  font-variant-numeric: tabular-nums;
}

.item-total.is-pending {
  color: var(--amber-ink);
}

.item-unit {
  font-size: 11.5px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 680px) {
  .item-card {
    grid-template-columns: 36px minmax(0, 1fr);
    padding: 14px;
  }

  .item-pricing {
    grid-column: 2;
    flex-direction: row;
    align-items: baseline;
    justify-content: flex-start;
    gap: 8px;
    padding-top: 2px;
    text-align: left;
    white-space: normal;
  }
}
</style>
