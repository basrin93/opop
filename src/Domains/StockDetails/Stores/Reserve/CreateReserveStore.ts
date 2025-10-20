import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import CreateReserveService from '@/Domains/StockDetails/API/Reserve/UpdatedReserveService';
import { useNotifications } from '@/common/useNotifications';

export const useCreateReserveStore = defineStore('createReserve', () => {
  const { showErrorNotification } = useNotifications();

  // State
  const selectedUserId = ref('');
  const seizedPropertyUids = ref<string[]>([]);
  const isCreating = ref(false);
  const showResultModal = ref(false);
  const createResult = ref<| null>(null);

  // Getters
  const currentDate = computed(() => new Date().toISOString());

  const endDate = computed(() => {
    const date = new Date();
    date.setDate(date.getDate() + 7);
    return date.toISOString();
  });

  const canCreateReserve = computed(() => {
    return selectedUserId.value && seizedPropertyUids.value.length > 0;
  });

  const initialize = (uids: string[]) => {
    seizedPropertyUids.value = uids;
    reset();
  };

  const reset = () => {
    selectedUserId.value = '';
    createResult.value = null;
    showResultModal.value = false;
  };

  const fullReset = () => {
    reset();
    seizedPropertyUids.value = [];
  };

  const closeResultModal = () => {
    showResultModal.value = false;
  };

  const createReserve = async (): Promise<boolean> => {
    if (!canCreateReserve.value) {
      showErrorNotification('Не хватает данных для создания резерва');
      return false;
    }

    try {
      isCreating.value = true;
      const response = await CreateReserveService.createReserve(
        selectedUserId.value,
        seizedPropertyUids.value
      );

      createResult.value = response;
      showResultModal.value = true;

      return response.successed > 0;
    } catch (error) {
      console.error('Ошибка создания резерва:', error);
      showErrorNotification('Ошибка создания резерва');
      return false;
    } finally {
      isCreating.value = false;
    }
  };

  return {
    // State
    selectedUserId,
    seizedPropertyUids,
    isCreating,
    showResultModal,
    createResult,

    // Getters
    currentDate,
    endDate,
    canCreateReserve,

    // Actions
    initialize,
    reset,
    fullReset,
    closeResultModal,
    createReserve,
  };
});
