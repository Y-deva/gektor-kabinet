<script setup lang="ts">
import type { OrderView } from '../domain/view';

defineProps<{
  view: OrderView;
}>();
</script>

<template>
  <section class="card buyer-card" aria-labelledby="buyer-title">
    <div class="card-header">
      <div>
        <p class="section-eyebrow">Покупатель</p>
        <h2 id="buyer-title" class="section-title">Реквизиты</h2>
      </div>
      <span v-if="view.order.payer.isFictional" class="badge badge--neutral badge--plain">
        Демо-данные
      </span>
    </div>

    <p class="buyer-name">{{ view.order.payer.name }}</p>

    <dl class="requisites">
      <div class="requisite-row">
        <dt>ИНН</dt>
        <dd class="mono">{{ view.order.payer.inn }}</dd>
      </div>
      <div class="requisite-row">
        <dt>КПП</dt>
        <dd class="mono">{{ view.order.payer.kpp }}</dd>
      </div>
      <div class="requisite-row">
        <dt>Адрес</dt>
        <dd>{{ view.order.payer.address }}</dd>
      </div>
      <div class="requisite-row">
        <dt>Email</dt>
        <dd>{{ view.order.payer.email }}</dd>
      </div>
    </dl>

    <p class="buyer-note">{{ view.order.payer.note }}</p>
  </section>
</template>

<style scoped>
.buyer-card {
  padding: 22px 24px;
}

.buyer-name {
  margin-top: 12px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  color: var(--ink-strong);
}

.requisites {
  margin-top: 12px;
  border-top: 1px solid var(--line);
}

.requisite-row {
  display: grid;
  grid-template-columns: 76px minmax(0, 1fr);
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
}

.requisite-row dt {
  font-size: 12px;
  color: var(--muted);
}

.requisite-row dd {
  font-size: 12.5px;
  font-weight: 500;
  color: var(--ink);
  overflow-wrap: anywhere;
}

.mono {
  font-family: var(--font-mono);
  font-size: 12px !important;
  letter-spacing: 0.01em;
}

.buyer-note {
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid var(--line-soft);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--muted);
}

@media (max-width: 560px) {
  .buyer-card {
    padding: 20px 18px;
  }
}
</style>
