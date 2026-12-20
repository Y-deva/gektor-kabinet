<script setup lang="ts">
import AppHeader from './components/AppHeader.vue';
import DemoSwitcher from './components/DemoSwitcher.vue';
import OrderSummaryCard from './components/OrderSummaryCard.vue';
import StatusActionCard from './components/StatusActionCard.vue';
import PaymentCard from './components/PaymentCard.vue';
import ItemsSection from './components/ItemsSection.vue';
import BuyerCard from './components/BuyerCard.vue';
import ShippingCard from './components/ShippingCard.vue';
import AppFooter from './components/AppFooter.vue';
import { useScenario } from './composables/useScenario';

const { scenarioId, view, copy, selectScenario } = useScenario();
</script>

<template>
  <div class="page">
    <AppHeader />

    <main class="page-main">
      <div class="container">
        <DemoSwitcher :current="scenarioId" @change="selectScenario" />

        <div class="layout">
          <OrderSummaryCard :view="view" :copy="copy" />

          <div class="top-grid">
            <StatusActionCard :view="view" :copy="copy" />
            <PaymentCard :view="view" :copy="copy" />
          </div>

          <div class="details-grid">
            <ItemsSection :view="view" :copy="copy" />
            <div class="side-stack">
              <BuyerCard :view="view" />
              <ShippingCard :view="view" />
            </div>
          </div>
        </div>
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.page-main {
  flex: 1;
  padding: 22px 0 44px;
}

.layout {
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-top: 18px;
}

.top-grid,
.details-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(320px, 0.95fr);
  gap: 20px;
  align-items: start;
}

.side-stack {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

@media (max-width: 980px) {
  .top-grid,
  .details-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 560px) {
  .page-main {
    padding-top: 16px;
    padding-bottom: 32px;
  }

  .layout {
    gap: 16px;
    margin-top: 14px;
  }

  .top-grid,
  .details-grid,
  .side-stack {
    gap: 16px;
  }
}
</style>
