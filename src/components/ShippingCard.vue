<script setup lang="ts">
import { computed } from 'vue';
import type { OrderView } from '../domain/view';
import { formatShippingEta } from '../domain/money';

interface ShippingGroup {
  eta: string;
  ids: number[];
}

const props = defineProps<{
  view: OrderView;
}>();

const groups = computed<ShippingGroup[]>(() => {
  const map = new Map<string, number[]>();
  for (const item of props.view.order.items) {
    if (item.status === 'matched' && item.shippingEta) {
      const ids = map.get(item.shippingEta) ?? [];
      ids.push(item.id);
      map.set(item.shippingEta, ids);
    }
  }
  return [...map.entries()].map(([eta, ids]) => ({
    eta: formatShippingEta(eta),
    ids,
  }));
});

const pendingItems = computed(() => props.view.summary.pendingItems);

function formatIds(ids: number[]): string {
  const sorted = [...ids].sort((a, b) => a - b);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (first === undefined || last === undefined) {
    return '';
  }
  const consecutive = sorted.every(
    (id, index) => index === 0 || id === (sorted[index - 1] ?? -1) + 1,
  );
  return consecutive && sorted.length > 1 ? `№${first}–${last}` : `№${sorted.join(', ')}`;
}
</script>

<template>
  <section class="card shipping-card" aria-labelledby="shipping-title">
    <div class="card-header">
      <div>
        <p class="section-eyebrow">Доставка</p>
        <h2 id="shipping-title" class="section-title">Сроки отгрузки</h2>
      </div>
    </div>

    <ul class="shipping-list">
      <li v-for="group in groups" :key="group.eta" class="shipping-row">
        <span class="shipping-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M3.5 6.5h10v10h-10zM13.5 10h3.7l2.8 3v3.5h-6.5" />
            <circle cx="7" cy="17.2" r="1.8" />
            <circle cx="16.8" cy="17.2" r="1.8" />
          </svg>
        </span>
        <div class="shipping-copy">
          <p class="shipping-eta">{{ group.eta }}</p>
          <p class="shipping-ids">Позиции {{ formatIds(group.ids) }}</p>
        </div>
      </li>

      <li v-for="item in pendingItems" :key="`pending-${item.id}`" class="shipping-row is-pending">
        <span class="shipping-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7.5v5l3.2 2" />
          </svg>
        </span>
        <div class="shipping-copy">
          <p class="shipping-eta">Срок появится после подбора</p>
          <p class="shipping-ids">Позиция №{{ item.id }} · {{ item.clientName }}</p>
        </div>
      </li>
    </ul>

    <p class="shipping-note">Сроки указаны после оплаты счёта. Отгрузка — со склада поставщика.</p>
  </section>
</template>

<style scoped>
.shipping-card {
  padding: 22px 24px;
}

.shipping-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 14px;
}

.shipping-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid var(--line-soft);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
}

.shipping-row.is-pending {
  border-color: var(--amber-line);
  background: var(--amber-bg);
}

.shipping-icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--brand-line);
  border-radius: var(--radius-sm);
  background: var(--brand-soft);
  color: var(--brand);
  flex: 0 0 auto;
}

.shipping-row.is-pending .shipping-icon {
  border-color: var(--amber-line);
  background: var(--surface);
  color: var(--amber-ink);
}

.shipping-icon svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.shipping-copy {
  min-width: 0;
}

.shipping-eta {
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--ink-strong);
}

.shipping-row.is-pending .shipping-eta {
  color: var(--amber-ink);
}

.shipping-ids {
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.shipping-note {
  margin-top: 12px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--muted);
}

@media (max-width: 560px) {
  .shipping-card {
    padding: 20px 18px;
  }
}
</style>
