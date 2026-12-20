import { computed, ref, watch, type Ref } from 'vue';
import { buildOrderView, type OrderView } from '../domain/view';
import { DEMO_SCENARIOS, SCENARIO_IDS, isScenarioId } from '../domain/scenarios';
import { getScenarioCopy, type ScenarioCopy } from '../domain/copy';
import type { Order, ScenarioId } from '../domain/types';

const DEFAULT_SCENARIO: ScenarioId = 'sourcing';

function readScenarioFromUrl(): ScenarioId {
  if (typeof window === 'undefined') {
    return DEFAULT_SCENARIO;
  }
  const value = new URLSearchParams(window.location.search).get('state');
  return isScenarioId(value) ? value : DEFAULT_SCENARIO;
}

function writeScenarioToUrl(id: ScenarioId): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    const url = new URL(window.location.href);
    if (id === DEFAULT_SCENARIO) {
      url.searchParams.delete('state');
    } else {
      url.searchParams.set('state', id);
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  } catch {
    // The reactive state has already changed; URL synchronisation is best-effort.
  }
}

export function useScenario(order: Ref<Order | null>) {
  const scenarioId = ref<ScenarioId>(readScenarioFromUrl());

  const scenarios = computed(() => SCENARIO_IDS.map((id) => DEMO_SCENARIOS[id]));
  const view = computed<OrderView | null>(() =>
    order.value ? buildOrderView(order.value, scenarioId.value) : null,
  );
  const copy = computed<ScenarioCopy | null>(() =>
    view.value ? getScenarioCopy(view.value) : null,
  );

  watch(
    scenarioId,
    (next, previous) => {
      if (next !== previous) {
        writeScenarioToUrl(next);
      }
    },
    { flush: 'sync' },
  );

  function selectScenario(id: ScenarioId): void {
    scenarioId.value = id;
  }

  return {
    scenarioId,
    scenarios,
    view,
    copy,
    selectScenario,
  };
}
