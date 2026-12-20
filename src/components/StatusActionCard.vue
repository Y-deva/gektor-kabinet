<script setup lang="ts">
import { computed } from 'vue';
import type { OrderView } from '../domain/view';
import type { ScenarioCopy } from '../domain/copy';
import { PROCESSING_STEPS, getProcessingStepIndex } from '../domain/scenarios';

type StepState = 'done' | 'current' | 'future';

const props = defineProps<{
  view: OrderView;
  copy: ScenarioCopy;
}>();

const timeline = computed(() => {
  const currentIndex = getProcessingStepIndex(props.view.scenario.processing);
  return PROCESSING_STEPS.map((step, index) => ({
    ...step,
    state: (index < currentIndex
      ? 'done'
      : index === currentIndex
        ? 'current'
        : 'future') as StepState,
  }));
});
</script>

<template>
  <section class="card status-card" aria-labelledby="status-title">
    <div class="status-top">
      <div>
        <p class="section-eyebrow">Что происходит сейчас</p>
        <h2 id="status-title" class="section-title status-title">{{ copy.processingTitle }}</h2>
        <p class="status-summary">{{ copy.processingSummary }}</p>
      </div>
      <span class="badge" :class="copy.actionRequired ? 'badge--attention' : 'badge--neutral'">
        {{ copy.actionBadge }}
      </span>
    </div>

    <p class="status-detail">{{ copy.statusDetail }}</p>

    <div class="action-box" :class="{ 'is-required': copy.actionRequired }">
      <span class="action-icon" aria-hidden="true">
        <svg v-if="copy.actionRequired" viewBox="0 0 24 24">
          <path d="M12 3.8 21 19.5H3L12 3.8Z" />
          <path d="M12 9.8v4.6M12 17.1v.2" />
        </svg>
        <svg v-else viewBox="0 0 24 24">
          <path
            d="M12 3.5 14.7 8.9l5.9.8-4.3 4.2 1 5.9-5.3-2.8-5.3 2.8 1-5.9L3.4 9.7l5.9-.8L12 3.5Z"
          />
        </svg>
      </span>
      <div class="action-content">
        <p class="action-label">
          {{ copy.actionRequired ? 'Что нужно сделать' : 'Что делать сейчас' }}
        </p>
        <p class="action-text">{{ copy.actionText }}</p>
      </div>
    </div>

    <div class="next-step">
      <span class="next-label">Что дальше</span>
      <p class="next-text">{{ copy.nextStep }}</p>
    </div>

    <div class="timeline-block">
      <p class="timeline-title">Этапы обработки</p>
      <ol class="timeline" aria-label="Этапы обработки заявки">
        <li
          v-for="(step, index) in timeline"
          :key="step.id"
          class="timeline-step"
          :class="`is-${step.state}`"
          :aria-current="step.state === 'current' ? 'step' : undefined"
        >
          <span class="timeline-marker" aria-hidden="true">
            <svg v-if="step.state === 'done'" viewBox="0 0 20 20">
              <path d="m5 10.4 3.2 3.2L15 6.9" />
            </svg>
            <template v-else>{{ index + 1 }}</template>
          </span>
          <span class="timeline-copy">
            <span class="timeline-label">{{ step.label }}</span>
            <span class="timeline-hint">{{ step.hint }}</span>
          </span>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.status-card {
  padding: 24px 26px;
}

.status-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.status-title {
  font-size: 22px;
}

.status-summary {
  max-width: 560px;
  margin-top: 7px;
  font-size: 14px;
  line-height: 1.55;
  color: var(--muted);
}

.status-detail {
  margin-top: 14px;
  padding-left: 13px;
  border-left: 3px solid var(--brand);
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.5;
  color: var(--ink);
}

.action-box {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  margin-top: 18px;
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
}

.action-box.is-required {
  border-color: var(--attention-line);
  background: var(--attention-bg);
}

.action-icon {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border: 1px solid var(--line-soft);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--brand);
  flex: 0 0 auto;
}

.action-box.is-required .action-icon {
  border-color: var(--attention-line);
  color: var(--attention-ink);
}

.action-icon svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.action-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--brand);
}

.action-box.is-required .action-label {
  color: var(--attention-ink);
}

.action-text {
  margin-top: 3px;
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ink);
}

.next-step {
  display: flex;
  align-items: baseline;
  gap: 12px;
  margin-top: 14px;
  padding: 0 2px;
}

.next-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--muted);
  white-space: nowrap;
}

.next-text {
  font-size: 13px;
  line-height: 1.5;
  color: var(--muted);
}

.timeline-block {
  margin-top: 20px;
  padding-top: 18px;
  border-top: 1px solid var(--line);
}

.timeline-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
}

.timeline {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}

.timeline-step {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 9px;
  padding-right: 8px;
  min-width: 0;
}

.timeline-step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 13px;
  left: 31px;
  right: -4px;
  height: 1px;
  background: var(--line);
}

.timeline-step.is-done:not(:last-child)::after {
  background: var(--brand-line);
}

.timeline-marker {
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border: 1px solid var(--line-strong);
  border-radius: 50%;
  background: var(--surface);
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  flex: 0 0 auto;
  z-index: 1;
}

.timeline-marker svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.timeline-step.is-done .timeline-marker {
  border-color: var(--brand);
  background: var(--brand);
  color: #fff;
}

.timeline-step.is-current .timeline-marker {
  border-color: var(--brand);
  background: var(--brand);
  color: #fff;
  box-shadow: none;
}

.timeline-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-top: 3px;
  min-width: 0;
}

.timeline-label {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--muted-strong);
}

.timeline-step.is-done .timeline-label {
  color: var(--ink);
}

.timeline-step.is-current .timeline-label {
  color: var(--ink-strong);
  font-weight: 600;
}

.timeline-hint {
  font-size: 10.5px;
  line-height: 1.35;
  color: var(--muted);
}

.timeline-step.is-future .timeline-label,
.timeline-step.is-future .timeline-hint {
  color: var(--muted);
  opacity: 0.72;
}

@media (max-width: 1080px) {
  .timeline {
    grid-template-columns: 1fr;
    gap: 0;
    margin-top: 12px;
  }

  .timeline-step {
    padding: 0 0 14px;
  }

  .timeline-step:last-child {
    padding-bottom: 0;
  }

  .timeline-step:not(:last-child)::after {
    top: 29px;
    bottom: -2px;
    left: 13px;
    right: auto;
    width: 1px;
    height: auto;
  }

  .timeline-copy {
    padding-top: 2px;
  }
}

@media (max-width: 560px) {
  .status-card {
    padding: 20px 18px;
  }

  .status-top {
    flex-direction: column;
    gap: 10px;
  }

  .status-title {
    font-size: 20px;
  }

  .next-step {
    flex-direction: column;
    gap: 4px;
  }
}
</style>
