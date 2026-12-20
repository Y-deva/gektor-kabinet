<script setup lang="ts">
import type { OrderView } from '../domain/view';
import type { ScenarioCopy } from '../domain/copy';

defineProps<{
  view: OrderView;
  copy: ScenarioCopy;
}>();
</script>

<template>
  <section id="payment" class="card payment-card" aria-labelledby="payment-title">
    <div class="card-header">
      <div>
        <p class="section-eyebrow">Оплата</p>
        <h2 id="payment-title" class="section-title">Счёт и статус оплаты</h2>
      </div>
      <span class="badge" :class="`badge--${copy.paymentTone}`">{{ copy.paymentLabel }}</span>
    </div>

    <div class="invoice-box">
      <span class="invoice-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M7 3.5h6.8L18 7.7v12.8H7V3.5Z" />
          <path d="M13.6 3.7v4.2h4.2M9.7 12.3h5.6M9.7 15.6h5.6" />
        </svg>
      </span>
      <div class="invoice-copy">
        <p class="invoice-name">Счёт № {{ view.order.invoice.number }}</p>
        <p class="invoice-caption">{{ copy.invoiceCaption }}</p>
      </div>
      <span v-if="view.order.invoice.isTraining" class="invoice-tag">PDF</span>
    </div>

    <a
      class="btn btn--primary payment-btn"
      :href="view.invoiceUrl"
      :download="view.invoiceFilename"
      :aria-label="`${copy.invoiceLabel}: ${view.invoiceFilename}`"
    >
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 4v10.5M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
      </svg>
      {{ copy.invoiceLabel }}
    </a>

    <p class="invoice-hint">
      {{ view.invoiceFilename }} · учебный документ, реальные средства не списываются
    </p>

    <p class="payment-note">{{ copy.paymentNote }}</p>

    <div class="training-note">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 11v5M12 7.7v.2" />
      </svg>
      <p>{{ view.order.invoice.note }}</p>
    </div>
  </section>
</template>

<style scoped>
.payment-card {
  padding: 24px;
}

.invoice-box {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-top: 16px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
}

.invoice-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--brand-line);
  border-radius: var(--radius-sm);
  background: var(--brand-soft);
  color: var(--brand);
  flex: 0 0 auto;
}

.invoice-icon svg {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.invoice-copy {
  min-width: 0;
}

.invoice-name {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ink-strong);
  overflow-wrap: anywhere;
}

.invoice-caption {
  margin-top: 2px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--muted);
}

.invoice-tag {
  margin-left: auto;
  padding: 2px 6px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.06em;
  color: var(--muted-strong);
  flex: 0 0 auto;
}

.payment-btn {
  width: 100%;
  margin-top: 14px;
}

.invoice-hint {
  margin-top: 8px;
  font-size: 11.5px;
  line-height: 1.4;
  text-align: center;
  color: var(--muted);
}

.payment-note {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--muted);
}

.training-note {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid var(--amber-line);
  border-radius: var(--radius-sm);
  background: var(--amber-bg);
  color: var(--amber-ink);
}

.training-note .icon {
  width: 15px;
  height: 15px;
  margin-top: 1px;
}

.training-note p {
  font-size: 11.5px;
  line-height: 1.45;
}

@media (max-width: 560px) {
  .payment-card {
    padding: 20px 18px;
  }
}
</style>
