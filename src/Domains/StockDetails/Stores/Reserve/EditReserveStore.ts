import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import ReserveService, {
  ReserveOperationResponse,
} from '@/Domains/StockDetails/API/Reserve/UpdatedReserveService';
import SeizedPropertyStatusService from '@/Domains/StockDetails/API/Status/SeizedPropertyStatusService';
import { SeizedPropertyStatus } from '@/Domains/StockDetails/Enums/SeizedPropertyStatus';
import { useNotifications } from '@/common/useNotifications';

interface ReserveResponsible {
  reserveResponsibleUserId: string;
  reserveResponsibleUserName: string;
}

interface ClosedBy {
  uid: string;
  name: string;
}

interface Reserve {
  uid: string;
  reserve_responsible: ReserveResponsible;
  start_date: string;
  end_date: string;
  closed_by: ClosedBy | null;
  duration: number;
}

export const useEditReserveStore = defineStore('editReserve', () => {
  const { showErrorNotification, showSuccessNotification } = useNotifications();

  const selectedUserId = ref('');
  const originalUserId = ref('');
  const currentReserve = ref<Reserve | null>(null);
  const seizedPropertyUids = ref<string[]>([]);

  const isUpdating = ref(false);
  const isExtending = ref(false);
  const isClosing = ref(false);
  const showConfirmModal = ref(false);
  const showExtendModal = ref(false);
  const showCloseModal = ref(false);
  const showResultModal = ref(false);
  const updateResult = ref<ReserveOperationResponse | null>(null);

  const hasChanges = computed(() => {
    return selectedUserId.value !== originalUserId.value && selectedUserId.value;
  });

  const isProcessing = computed(() => {
    return isUpdating.value || isExtending.value || isClosing.value;
  });

  const initializeReserve = (reserve: Reserve | null, uids: string | string[]) => {
    currentReserve.value = reserve;

    if (Array.isArray(uids)) {
      seizedPropertyUids.value = uids;
    } else if (typeof uids === 'string' && uids) {
      seizedPropertyUids.value = [uids];
    } else {
      seizedPropertyUids.value = [];
    }

    const responsibleUserId = reserve?.reserve_responsible?.reserveResponsibleUserId || '';
    selectedUserId.value = responsibleUserId;
    originalUserId.value = responsibleUserId;

    resetModals();
  };

  const resetModals = () => {
    showConfirmModal.value = false;
    showExtendModal.value = false;
    showCloseModal.value = false;
    showResultModal.value = false;
  };

  const reset = () => {
    selectedUserId.value = originalUserId.value;
    updateResult.value = null;
    resetModals();
  };

  const openConfirmModal = () => {
    if (hasChanges.value) showConfirmModal.value = true;
  };
  const openExtendModal = () => (showExtendModal.value = true);
  const openCloseModal = () => (showCloseModal.value = true);
  const closeConfirmModal = () => (showConfirmModal.value = false);
  const closeExtendModal = () => (showExtendModal.value = false);
  const closeCloseModal = () => (showCloseModal.value = false);

  const updateReserveUser = async (): Promise<boolean> => {
    if (seizedPropertyUids.value.length === 0 || !selectedUserId.value) {
      showErrorNotification('Не хватает данных для обновления резерва');
      return false;
    }
    try {
      isUpdating.value = true;
      const response = await ReserveService.updateResponsibleUser(
          seizedPropertyUids.value,
          selectedUserId.value
      );
      updateResult.value = response;
      showConfirmModal.value = false;
      showResultModal.value = true;
      return response.successed > 0;
    } catch (error) {
      showErrorNotification('Ошибка обновления резерва');
      showConfirmModal.value = false;
      return false;
    } finally {
      isUpdating.value = false;
    }
  };

  const extendReserve = async (): Promise<boolean> => {
    if (seizedPropertyUids.value.length === 0) {
      showErrorNotification('Не хватает данных для продления резерва');
      return false;
    }
    try {
      isExtending.value = true;
      const response = await ReserveService.extendReserve(seizedPropertyUids.value);
      updateResult.value = response;
      showExtendModal.value = false;
      showResultModal.value = true;
      return response.successed > 0;
    } catch (error) {
      showErrorNotification('Ошибка продления резерва');
      showExtendModal.value = false;
      return false;
    } finally {
      isExtending.value = false;
    }
  };

  const updateStatusToFreeSale = async (uids: string[]) => {
    const failedUpdates: string[] = [];

    for (const uid of uids) {
      try {
        await SeizedPropertyStatusService.updateStatus(uid, SeizedPropertyStatus.FreeSale);
      } catch (error) {
        failedUpdates.push(uid);
      }
    }

    if (failedUpdates.length > 0) {
      showErrorNotification(
          `Не удалось изменить статус для ${failedUpdates.length} ${failedUpdates.length === 1 ? 'объекта' : 'объектов'}`
      );
    } else if (uids.length > 0) {
      showSuccessNotification('Статус изменен на "В свободной продаже"');
    }
  };

  const closeReserve = async (): Promise<boolean> => {
    if (seizedPropertyUids.value.length === 0) {
      showErrorNotification('Не хватает данных для завершения резерва');
      return false;
    }
    try {
      isClosing.value = true;
      const response = await ReserveService.closeReserve(seizedPropertyUids.value);
      updateResult.value = response;
      showCloseModal.value = false;
      showResultModal.value = true;

      if (response.successed > 0) {
        await updateStatusToFreeSale(seizedPropertyUids.value);
      }

      return response.successed > 0;
    } catch (error) {
      showErrorNotification('Ошибка завершения резерва');
      showCloseModal.value = false;
      return false;
    } finally {
      isClosing.value = false;
    }
  };

  const closeReserveSilently = async (uids: string[]): Promise<boolean> => {
    if (!uids || uids.length === 0) {
      return false;
    }
    try {
      const response = await ReserveService.closeReserve(uids);
      return response.successed > 0;
    } catch (error) {
      return false;
    }
  };

  return {
    selectedUserId,
    originalUserId,
    currentReserve,
    seizedPropertyUids,
    isUpdating,
    isExtending,
    isClosing,
    showConfirmModal,
    showExtendModal,
    showCloseModal,
    showResultModal,
    updateResult,
    hasChanges,
    isProcessing,
    initializeReserve,
    reset,
    openConfirmModal,
    openExtendModal,
    openCloseModal,
    closeConfirmModal,
    closeExtendModal,
    closeCloseModal,
    updateReserveUser,
    extendReserve,
    closeReserve,
    closeReserveSilently,
  };
});