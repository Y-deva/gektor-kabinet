import { onMounted, ref, shallowRef } from 'vue';
import { ApiError, fetchOrder } from '../api/client';
import type { Order } from '../domain/types';

export function useOrder() {
  const order = shallowRef<Order | null>(null);
  const loading = ref(true);
  const error = ref<string | null>(null);
  let requestId = 0;

  async function load(): Promise<void> {
    const current = ++requestId;
    loading.value = true;
    error.value = null;
    try {
      const loadedOrder = await fetchOrder();
      if (current !== requestId) {
        return;
      }
      order.value = loadedOrder;
    } catch (cause) {
      if (current !== requestId) {
        return;
      }
      order.value = null;
      error.value = cause instanceof ApiError ? cause.message : 'Не удалось загрузить заявку';
    } finally {
      if (current === requestId) {
        loading.value = false;
      }
    }
  }

  onMounted(() => {
    void load();
  });

  return { order, loading, error, reload: load };
}
