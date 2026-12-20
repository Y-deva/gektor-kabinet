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
  padding: 16px 20px;
  border-radius: 22px;
  background:
    radial-gradient(420px 180px at 95% 0%, rgb(217 243 111 / 18%), transparent 70%),
    linear-gradient(135deg, #14251e 0%, #0d1c16 100%);
  border: 1px solid rgb(255 255 255 / 8%);
  box-shadow: 0 18px 42px rgb(10 26 20 / 16%);
  color: #fff;
}

.demo-intro {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  min-width: 210px;
}

.demo-pulse {
  width: 9px;
  height: 9px;
  margin-top: 5px;
  border-radius: 50%;
  background: var(--lime);
  box-shadow: 0 0 0 5px rgb(217 243 111 / 14%);
  flex: 0 0 auto;
}

.demo-title {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--lime);
}

.demo-sub {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.4;
  color: rgb(255 255 255 / 62%);
}

.demo-tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
  padding: 4px;
  background: rgb(255 255 255 / 7%);
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 14px;
}

.demo-tab {
  padding: 8px 12px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: rgb(255 255 255 / 66%);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color 0.16s ease,
    color 0.16s ease;
}

.demo-tab:hover {
  color: #fff;
  background: rgb(255 255 255 / 8%);
}

.demo-tab.is-active {
  background: var(--lime);
  color: #1a2608;
  box-shadow: 0 4px 12px rgb(0 0 0 / 18%);
}

.demo-tab:focus-visible {
  outline: 3px solid rgb(217 243 111 / 65%);
  outline-offset: 2px;
}

.demo-notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 9px 4px 0;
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
    border-radius: 18px;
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
