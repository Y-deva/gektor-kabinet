<script setup lang="ts">
import { computed } from 'vue';
import type { OrderView } from '../domain/view';
import type { ScenarioCopy } from '../domain/copy';
import { formatMoney } from '../domain/money';
import { getProcessingStep } from '../domain/scenarios';

const props = defineProps<{
  view: OrderView;
  copy: ScenarioCopy;
}>();

const progressItems = computed(() =>
  props.view.order.items.map((item) => ({
    id: item.id,
    matched: item.status === 'matched',
  })),
);

const processingLabel = computed(() => getProcessingStep(props.view.scenario.processing).label);

const statusTone = computed(() => {
  switch (props.view.scenario.processing) {
    case 'sourcing':
      return 'amber';
    case 'offer_ready':
      return 'attention';
    case 'in_progress':
      return 'green';
    default:
      return 'neutral';
  }
});
</script>

<template>
  <section id="order" class="card summary-card" aria-labelledby="order-title">
    <div class="summary-head">
      <div>
        <p class="section-eyebrow">Карточка заявки</p>
        <h1 id="order-title" class="order-title">Заявка № {{ view.order.number }}</h1>
        <p class="order-meta">
          <span>Учебная заявка</span>
          <span class="meta-dot" aria-hidden="true">·</span>
          <span>{{ view.summary.totalCount }} позиций</span>
          <span class="meta-dot" aria-hidden="true">·</span>
          <span>{{ view.order.payer.name }}</span>
        </p>
      </div>
      <span class="badge" :class="`badge--${statusTone}`">{{ processingLabel }}</span>
    </div>

    <div class="summary-grid">
      <div class="total-block">
        <p class="total-label">{{ copy.totalLabel }}</p>
        <div class="total-row">
          <p class="total-value">{{ formatMoney(view.order.totalKopecks) }}</p>
          <span class="badge" :class="`badge--${copy.totalTone}`">{{ copy.totalBadge }}</span>
        </div>
        <p class="total-caption">{{ copy.totalCaption }}</p>
        <p class="total-note">{{ copy.totalNote }}</p>
      </div>

      <div class="progress-block">
        <div class="progress-head">
          <span class="progress-title">Позиции заявки</span>
          <span class="progress-count">
            {{ view.summary.matchedCount }} из {{ view.summary.totalCount }}
          </span>
        </div>

        <div
          class="progress-bar"
          role="progressbar"
          :aria-valuemin="0"
          :aria-valuemax="view.summary.totalCount"
          :aria-valuenow="view.summary.matchedCount"
          :aria-valuetext="`Подобрано ${view.summary.matchedCount} из ${view.summary.totalCount} позиций`"
        >
          <span
            v-for="item in progressItems"
            :key="item.id"
            class="progress-seg"
            :class="{ 'is-matched': item.matched }"
            :title="`Позиция №${item.id}: ${item.matched ? 'подобрана' : 'ожидает подбора'}`"
          ></span>
        </div>

        <div class="progress-legend">
          <span class="legend-item">
            <i class="legend-dot is-matched" aria-hidden="true"></i>
            Подобрано — {{ view.summary.matchedCount }}
          </span>
          <span class="legend-item">
            <i class="legend-dot is-pending" aria-hidden="true"></i>
            Ожидает — {{ view.summary.pendingCount }}
          </span>
        </div>
        <p class="progress-note">Нумерация сегментов совпадает со строками заявки ниже.</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.summary-card {
  padding: 24px 26px 26px;
}

.summary-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
}

.order-title {
  font-size: clamp(28px, 3vw, 36px);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--ink-strong);
}

.order-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 13px;
  color: var(--muted);
}

.meta-dot {
  color: var(--line-strong);
}

.summary-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(300px, 0.85fr);
  gap: 24px;
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
}

.total-label {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--muted);
}

.total-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  margin-top: 7px;
}

.total-value {
  font-size: clamp(36px, 4.6vw, 52px);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1;
  color: var(--ink-strong);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.total-caption {
  margin-top: 12px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink);
}

.total-note {
  max-width: 470px;
  margin-top: 5px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--muted);
}

.progress-block {
  padding: 16px;
  border: 1px solid var(--line-soft);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
}

.progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.progress-title {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink);
}

.progress-count {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--brand);
  font-variant-numeric: tabular-nums;
}

.progress-bar {
  display: flex;
  gap: 4px;
  margin-top: 10px;
}

.progress-seg {
  flex: 1 1 0;
  height: 10px;
  min-width: 6px;
  border: 1px solid var(--amber-line);
  border-radius: 2px;
  background: var(--amber-bg);
}

.progress-seg.is-matched {
  border-color: var(--brand);
  background: var(--brand);
}

.progress-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-top: 12px;
  font-size: 12px;
  color: var(--muted-strong);
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 2px;
}

.legend-dot.is-matched {
  background: var(--brand);
}

.legend-dot.is-pending {
  background: var(--amber-dot);
}

.progress-note {
  margin-top: 9px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--muted);
}

@media (max-width: 820px) {
  .summary-grid {
    grid-template-columns: 1fr;
    gap: 20px;
  }
}

@media (max-width: 560px) {
  .summary-card {
    padding: 20px 18px 20px;
  }

  .summary-head {
    flex-direction: column;
    gap: 10px;
  }

  .total-row {
    gap: 9px;
  }

  .total-value {
    font-size: clamp(34px, 10vw, 44px);
  }
}
</style>
