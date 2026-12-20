<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  ApiError,
  confirmPaymentIntent,
  createPaymentIntent,
  fetchWeb3Config,
  type Web3Config,
} from '../api/client';
import type { OrderView } from '../domain/view';
import { formatMoney } from '../domain/money';
import {
  WalletError,
  connectWallet,
  ensureChain,
  getProvider,
  signPaymentTypedData,
} from '../web3/wallet';

type Phase = 'idle' | 'connecting' | 'signing' | 'confirming' | 'paid';

const props = defineProps<{
  view: OrderView;
}>();

const emit = defineEmits<{
  paid: [];
}>();

const config = ref<Web3Config | null>(null);
const phase = ref<Phase>('idle');
const errorMessage = ref('');
const walletAddress = ref('');

const actionable = computed(() => props.view.scenarioId === 'offer_ready');
const busy = computed(() => phase.value !== 'idle' && phase.value !== 'paid');
const buttonLabel = computed(() => {
  switch (phase.value) {
    case 'connecting':
      return 'Подключаем кошелёк…';
    case 'signing':
      return 'Ожидаем подпись…';
    case 'confirming':
      return 'Проверяем подпись…';
    default:
      return 'Оплатить через Web3';
  }
});
const unavailableText = computed(() =>
  props.view.scenarioId === 'sourcing'
    ? 'Счёт предварительный. Оплата станет доступна в состоянии «Предложение готово».'
    : 'Оплата уже отмечена как полученная в этом демо-состоянии.',
);

onMounted(async () => {
  try {
    config.value = await fetchWeb3Config();
  } catch {
    config.value = null;
  }
});

async function pay(): Promise<void> {
  if (busy.value || !actionable.value) {
    return;
  }
  errorMessage.value = '';
  phase.value = 'connecting';
  try {
    const provider = getProvider();
    const wallet = await connectWallet(provider);
    walletAddress.value = wallet.address;
    phase.value = 'signing';
    const intent = await createPaymentIntent('offer_ready');
    await ensureChain(provider, intent.chainId);
    const signature = await signPaymentTypedData(provider, wallet.address, intent.typedData);
    phase.value = 'confirming';
    const record = await confirmPaymentIntent(intent.id, wallet.address, signature);
    if (record.status !== 'authorized') {
      throw new ApiError('Сервер не подтвердил подпись платежа', 502);
    }
    phase.value = 'paid';
    emit('paid');
  } catch (cause) {
    phase.value = 'idle';
    if (cause instanceof WalletError || cause instanceof ApiError) {
      errorMessage.value = cause.message;
    } else {
      errorMessage.value = 'Не удалось подтвердить платёж';
    }
  }
}
</script>

<template>
  <section id="web3" class="card web3-card" aria-labelledby="web3-title">
    <div class="card-header">
      <div>
        <p class="section-eyebrow">Web3</p>
        <h2 id="web3-title" class="section-title">Оплата кошельком</h2>
      </div>
      <span class="badge badge--neutral">EIP-712</span>
    </div>

    <p class="web3-lead">
      Подпишите платёжное поручение в своём EVM-кошельке. Приватный ключ остаётся в кошельке, сервер
      проверяет подпись и фиксирует платёж.
    </p>

    <div class="web3-standards" aria-label="Используемые стандарты">
      <span>EIP-1193</span>
      <span>EIP-712</span>
      <span>EIP-155</span>
    </div>

    <div class="web3-amount">
      <span>{{ actionable ? 'Сумма к подписи' : 'Итог заявки' }}</span>
      <strong>{{ formatMoney(view.order.totalKopecks) }}</strong>
    </div>

    <div v-if="!actionable && phase !== 'paid'" class="web3-note">
      {{ unavailableText }}
    </div>

    <div v-else-if="phase === 'paid'" class="web3-success" role="status">
      <svg class="icon web3-success-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="m8.2 12.2 2.5 2.5 5.2-5.4" />
      </svg>
      <div>
        <p class="web3-success-title">Платёж подтверждён подписью</p>
        <p class="web3-success-text">
          Сервер проверил EIP-712 и сохранил факт авторизации.
          <span v-if="walletAddress">Кошелёк: {{ walletAddress }}.</span>
        </p>
      </div>
    </div>

    <template v-else>
      <button class="btn btn--primary web3-pay-btn" :disabled="busy" @click="pay">
        {{ buttonLabel }}
      </button>
      <p v-if="walletAddress" class="web3-wallet">
        Кошелёк: <code>{{ walletAddress }}</code>
      </p>
      <p v-if="errorMessage" class="web3-error" role="alert">{{ errorMessage }}</p>
    </template>

    <p v-if="config" class="web3-meta">
      Сеть {{ config.chainName }} · chainId {{ config.chainId }} ·
      {{ config.standards.join(' · ') }}
    </p>

    <div class="training-note">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 11v5M12 7.7v.2" />
      </svg>
      <p>Учебная демо-оплата: подпись проверяется, реальные средства не списываются.</p>
    </div>
  </section>
</template>

<style scoped>
.web3-card {
  padding: 24px;
}

.web3-lead {
  margin-top: 14px;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--muted);
}

.web3-standards {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.web3-standards span {
  padding: 2px 6px;
  border: 1px solid var(--brand-line);
  border-radius: var(--radius-sm);
  background: var(--brand-soft);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--brand);
}

.web3-amount {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  font-size: 12px;
  color: var(--muted);
}

.web3-amount strong {
  font-size: 16px;
  font-weight: 600;
  color: var(--ink-strong);
  white-space: nowrap;
}

.web3-note {
  margin-top: 14px;
  padding: 10px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  font-size: 12px;
  line-height: 1.45;
  color: var(--muted);
}

.web3-pay-btn {
  width: 100%;
  margin-top: 14px;
}

.web3-pay-btn:disabled {
  opacity: 0.65;
  cursor: wait;
}

.web3-wallet {
  margin-top: 10px;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--muted);
  overflow-wrap: anywhere;
}

.web3-wallet code {
  font-family: var(--font-mono);
  font-size: 10.5px;
  color: var(--ink);
}

.web3-error {
  margin-top: 10px;
  padding: 9px 11px;
  border: 1px solid var(--attention-line);
  border-radius: var(--radius-sm);
  background: var(--attention-bg);
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--attention-ink);
}

.web3-success {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 14px;
  padding: 12px;
  border: 1px solid var(--green-line);
  border-radius: var(--radius-sm);
  background: var(--green-bg);
  color: var(--green-ink);
}

.web3-success-icon {
  width: 17px;
  height: 17px;
  margin-top: 1px;
  flex: 0 0 auto;
}

.web3-success-title {
  font-size: 12.5px;
  font-weight: 600;
}

.web3-success-text {
  margin-top: 3px;
  font-size: 11.5px;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.web3-meta {
  margin-top: 12px;
  font-size: 11px;
  line-height: 1.4;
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
  .web3-card {
    padding: 20px 18px;
  }
}
</style>
