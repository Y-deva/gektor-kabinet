<script setup lang="ts">
import { computed } from 'vue';
import type { OrderView } from '../domain/view';
import type { ScenarioCopy } from '../domain/copy';
import { formatMoney } from '../domain/money';
import OrderItemCard from './OrderItemCard.vue';

const props = defineProps<{
  view: OrderView;
  copy: ScenarioCopy;
}>();

const subtitle = computed(() => {
  const { matchedCount, pendingCount, totalCount } = props.view.summary;
  if (pendingCount === 0) {
    return `Все ${totalCount} позиций подобраны: цены и сроки зафиксированы.`;
  }
  if (pendingCount === 1) {
    return `${matchedCount} из ${totalCount} позиций подобрано, ${pendingCount} ожидает подбора.`;
  }
  return `${matchedCount} из ${totalCount} позиций подобрано, ${pendingCount} ожидают подбора.`;
});
</script>

<template>
  <section id="items" class="card items-section" aria-labelledby="items-title">
    <div class="items-head">
      <div>
        <p class="section-eyebrow">Состав заявки</p>
        <h2 id="items-title" class="section-title">{{ view.summary.totalCount }} позиций</h2>
        <p class="section-subtitle">{{ subtitle }}</p>
      </div>
      <div class="items-counts" aria-label="Сводка по позициям">
        <span class="count-chip is-matched">
          <i aria-hidden="true"></i>
          {{ view.summary.matchedCount }} подобрано
        </span>
        <span v-if="view.summary.pendingCount > 0" class="count-chip is-pending">
          <i aria-hidden="true"></i>
          {{ view.summary.pendingCount }} в работе
        </span>
      </div>
    </div>

    <div class="items-list">
      <OrderItemCard v-for="item in view.order.items" :key="item.id" :item="item" />
    </div>

    <div class="items-total">
      <div>
        <p class="items-total-label">{{ copy.itemsTotalLabel }}</p>
        <p class="items-total-note">{{ copy.itemsTotalNote }}</p>
      </div>
      <p class="items-total-value">{{ formatMoney(view.order.totalKopecks) }}</p>
    </div>
  </section>
</template>

<style scoped>
.items-section {
  padding: 24px 24px 22px;
}

.items-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.items-counts {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
  padding-top: 2px;
}

.count-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--surface-soft);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted-strong);
  white-space: nowrap;
}

.count-chip i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--neutral-dot);
}

.count-chip.is-matched i {
  background: var(--brand);
}

.count-chip.is-pending {
  border-color: var(--amber-line);
  background: var(--amber-bg);
  color: var(--amber-ink);
}

.count-chip.is-pending i {
  background: var(--amber-dot);
}

.items-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 18px;
}

.items-total {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-top: 16px;
  padding: 16px 18px;
  border: 1px solid var(--brand-line);
  border-radius: 17px;
  background: linear-gradient(135deg, #f0f7f3 0%, #e9f3ee 100%);
}

.items-total-label {
  font-size: 13px;
  font-weight: 700;
  color: var(--ink-strong);
}

.items-total-note {
  margin-top: 3px;
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted-strong);
}

.items-total-value {
  font-size: clamp(22px, 3vw, 29px);
  font-weight: 760;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: var(--ink-strong);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 700px) {
  .items-head {
    flex-direction: column;
    gap: 10px;
  }

  .items-counts {
    justify-content: flex-start;
  }
}

@media (max-width: 560px) {
  .items-section {
    padding: 20px 16px 16px;
  }

  .items-total {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>
