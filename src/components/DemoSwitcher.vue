<script setup lang="ts">
import { computed } from 'vue';
import { DEMO_SCENARIOS, SCENARIO_IDS } from '../domain/scenarios';
import { DEMO_NOTICE } from '../domain/copy';
import type { ScenarioId } from '../domain/types';

const props = defineProps<{
  current: ScenarioId;
}>();

const emit = defineEmits<{
  change: [scenario: ScenarioId];
}>();

const scenarios = computed(() => SCENARIO_IDS.map((id) => DEMO_SCENARIOS[id]));

function select(id: ScenarioId): void {
  emit('change', id);
}
</script>

<template>
  <section class="demo-bar" aria-label="Демо-режим">
    <div class="demo-intro">
      <span class="demo-pulse" aria-hidden="true"></span>
      <div>
        <p class="demo-title">Демо-режим</p>
        <p class="demo-sub">Переключайте состояние — карточка и счёт обновятся</p>
      </div>
    </div>

    <div class="demo-tabs" role="group" aria-label="Состояние заявки">
      <button
        v-for="scenario in scenarios"
        :key="scenario.id"
        type="button"
        class="demo-tab"
        :class="{ 'is-active': props.current === scenario.id }"
        :aria-pressed="props.current === scenario.id"
        :title="scenario.shortHint"
        @click="select(scenario.id)"
      >
        {{ scenario.label }}
      </button>
    </div>
  </section>

  <p class="demo-notice">
    <svg class="notice-icon" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 9v4.2M10 6.4v.2" />
    </svg>
    <span>{{ DEMO_NOTICE }}</span>
  </p>
</template>

<style scoped>
.demo-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 15px 20px;
  border: 1px solid var(--line);
  border-left: 3px solid var(--brand);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--ink);
}

.demo-intro {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 210px;
}

.demo-pulse {
  width: 8px;
  height: 8px;
  margin-top: 4px;
  border-radius: 1px;
  background: var(--brand);
  flex: 0 0 auto;
}

.demo-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--brand);
}

.demo-sub {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
}

.demo-tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
  padding: 3px;
  background: var(--surface-soft);
  border: 1px solid var(--line-soft);
  border-radius: var(--radius-sm);
}

.demo-tab {
  padding: 7px 11px;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--muted);
  font-size: 12.5px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.12s ease,
    color 0.12s ease;
}

.demo-tab:hover {
  color: var(--ink);
  background: var(--surface);
}

.demo-tab.is-active {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
  box-shadow: none;
}

.demo-tab:focus-visible {
  outline: 2px solid var(--brand);
  outline-offset: 2px;
}

.demo-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 9px 2px 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
}

.notice-icon {
  width: 15px;
  height: 15px;
  margin-top: 2px;
  flex: 0 0 auto;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (max-width: 940px) {
  .demo-bar {
    flex-direction: column;
    align-items: stretch;
    gap: 12px;
  }

  .demo-tabs {
    justify-content: flex-start;
    flex-wrap: wrap;
  }
}

@media (max-width: 560px) {
  .demo-bar {
    padding: 14px;
  }

  .demo-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .demo-tab {
    width: 100%;
    padding: 8px 10px;
    font-size: 12px;
    white-space: normal;
  }
}
</style>
