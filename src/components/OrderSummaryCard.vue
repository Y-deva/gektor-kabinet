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
    <div class="summary-glow" aria-hidden="true"></div>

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
  position: relative;
  overflow: hidden;
  padding: 26px 28px 28px;
}

.summary-glow {
  position: absolute;
  top: -140px;
  right: -110px;
  width: 360px;
  height: 360px;
  border-radius: 50%;
  background: radial-gradient(circle, rgb(217 243 111 / 45%), transparent 66%);
  pointer-events: none;
}

.summary-head {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
}

.order-title {
  font-size: clamp(26px, 3.2vw, 34px);
  font-weight: 760;
  letter-spacing: -0.035em;
  line-height: 1.12;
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
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(300px, 0.85fr);
  gap: 28px;
  margin-top: 24px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
}

.total-label {
  font-size: 12px;
  font-weight: 650;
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
  font-size: clamp(40px, 5.4vw, 62px);
  font-weight: 760;
  letter-spacing: -0.045em;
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
  padding: 18px;
  border: 1px solid var(--line);
  border-radius: 18px;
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
  font-weight: 650;
  color: var(--ink);
}

.progress-count {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--brand);
  font-variant-numeric: tabular-nums;
}

.progress-bar {
  display: flex;
  gap: 5px;
  margin-top: 12px;
}

.progress-seg {
  flex: 1 1 0;
  height: 12px;
  min-width: 6px;
  border-radius: 4px;
  background:
    repeating-linear-gradient(135deg, rgb(209 140 31 / 22%) 0 3px, transparent 3px 6px),
    var(--amber-bg);
  border: 1px solid var(--amber-line);
}

.progress-seg.is-matched {
  background: linear-gradient(180deg, #1d7759 0%, var(--brand) 100%);
  border-color: var(--brand);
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
  width: 8px;
  height: 8px;
  border-radius: 3px;
  display: inline-block;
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
    padding: 20px 18px 22px;
  }

  .summary-head {
    flex-direction: column;
    gap: 10px;
  }

  .total-row {
    gap: 9px;
  }

  .total-value {
    font-size: clamp(36px, 11vw, 48px);
  }
}
</style>
