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
import Web3PaymentCard from './components/Web3PaymentCard.vue';
import { useOrder } from './composables/useOrder';
import { useScenario } from './composables/useScenario';

const { order, loading, error, reload } = useOrder();
const { scenarioId, view, copy, selectScenario } = useScenario(order);

function handleWeb3Paid(): void {
  selectScenario('in_progress');
}
</script>

<template>
  <div class="page">
    <AppHeader />

    <main class="page-main">
      <div class="container">
        <DemoSwitcher :current="scenarioId" @change="selectScenario" />

        <div v-if="loading" class="card state-card" role="status">Загружаем заявку…</div>

        <div v-else-if="error || !view || !copy" class="card state-card" role="alert">
          <p class="state-title">Не удалось загрузить заявку</p>
          <p class="state-text">{{ error ?? 'Сервер вернул пустой ответ' }}</p>
          <button class="btn btn--primary" type="button" @click="reload">Повторить</button>
        </div>

        <div v-else class="layout">
          <OrderSummaryCard :view="view" :copy="copy" />

          <div class="top-grid">
            <StatusActionCard :view="view" :copy="copy" />
            <div class="side-stack">
              <PaymentCard :view="view" :copy="copy" />
              <Web3PaymentCard :view="view" @paid="handleWeb3Paid" />
            </div>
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
  padding: 24px 0 56px;
}

.layout {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin-top: 20px;
}

.state-card {
  margin-top: 20px;
  padding: 28px;
}

.state-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--ink-strong);
}

.state-text {
  margin: 8px 0 16px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--muted);
}

.top-grid,
.details-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(320px, 0.95fr);
  gap: 24px;
  align-items: start;
}

.side-stack {
  display: flex;
  flex-direction: column;
  gap: 24px;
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
