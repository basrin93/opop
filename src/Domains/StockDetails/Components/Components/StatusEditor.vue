<template>
  <div class="status-editor">
    <v-select
        :key="selectKey"
        v-model="selectedValue"
        :items="store.availableStatuses"
        variant="plain"
        density="compact"
        hide-details
        class="status-select"
        @change="handleStatusChange"
    >
      <template #selection="{ item }">
        <StatusBadge :label="item" v-if="showStatusBadge" />
        <span class="value-text" v-else>{{ item }}</span>
      </template>
      <template #item="{ item }">
        <div class="d-flex align-center">
          <v-icon v-if="selectedValue === item" color="primary" size="small" class="mr-2">
            mdi-check
          </v-icon>
          <StatusBadge :label="item" :use-dynamic-styles="true" />
        </div>
      </template>
    </v-select>

    <v-dialog v-model="showConfirmDialog" max-width="400" @click:outside="cancelStatusChange">
      <v-card>
        <v-card-title class="text-h6"> Подтверждение изменения статуса </v-card-title>
        <v-card-text>
          Вы действительно хотите изменить статус на "{{ pendingStatus }}"?
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn color="grey" variant="text" @click="cancelStatusChange"> Отмена </v-btn>
          <v-btn color="primary" variant="text" @click="confirmStatusChange"> Подтвердить </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar v-model="showSuccessSnackbar" color="success" timeout="3000">
      Статус успешно изменен на "{{ currentStatusValue }}"
    </v-snackbar>

    <v-snackbar v-model="showErrorSnackbar" color="error" timeout="5000">
      {{ errorMessage }}
    </v-snackbar>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useCharacteristicsStore } from '@/Domains/StockDetails/Stores/characteristics';
import { useStockStore } from '@/Domains/Stock/Stores/stockStore';
import { useReservesStore } from '@/Domains/StockDetails/Stores/Reserve/useReservesStore';
import { useEditReserveStore } from '@/Domains/StockDetails/Stores/Reserve/EditReserveStore';
import StatusBadge from '@/Domains/Stock/Components/StatusBadge.vue';
import { SALE_TYPES } from '@/Domains/StockDetails/Constants/realizationSaleConstants';
import { useSalesStore } from '@/Domains/StockDetails/Stores/Realization/realizationSalesStore';
import { useRealizationModal } from '@/Domains/StockDetails/Composables/Realization/useRealizationModal';
import { useFeatures } from '@/composables/useFeatures';
import { SeizedPropertyStatus } from '@/Domains/StockDetails/Enums/SeizedPropertyStatus';

interface Props {
  value: string;
}

const props = defineProps<Props>();
const emit = defineEmits(['update:value', 'reserve-status-requested']);

const { openCreateSale, openEditSale } = useRealizationModal();
const { isEnabled } = useFeatures();
const isSaleTypeModalEnabled = isEnabled('SALE_TYPE_MODAL').value;

const store = useCharacteristicsStore();
const stockStore = useStockStore();
const salesStore = useSalesStore();
const reservesStore = useReservesStore();
const editReserveStore = useEditReserveStore();

const currentStatusValue = ref(props.value);
const showConfirmDialog = ref(false);
const showReserveCloseDialog = ref(false);
const showSuccessSnackbar = ref(false);
const pendingStatus = ref('');
const showStatusBadge = ref(true);
const selectKey = ref(0);
const showErrorSnackbar = ref(false);
const errorMessage = ref('Произошла ошибка при изменении статуса');
const isClosingReserve = ref(false);

const selectedValue = computed({
  get: () => currentStatusValue.value,
  set: newValue => {
    if (newValue !== currentStatusValue.value) {
      pendingStatus.value = newValue;
    }
  },
});

const isReserveStatus = (statusValue: string): boolean => {
  const statusCode = store.getStatusByName(statusValue)?.code;
  return statusCode === SeizedPropertyStatus.Reserved;
};

const hasActiveReserve = computed(() => {
  return reservesStore.reserves.some(reserve => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(reserve.start_date);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(reserve.end_date);
    endDate.setHours(23, 59, 59, 999);

    return today >= startDate && today <= endDate && !reserve.closed_by;
  });
});

const showError = (message: string) => {
  errorMessage.value = message;
  showErrorSnackbar.value = true;
};

const refreshStockData = async () => {
  if (stockStore.isInitialized) {
    await stockStore.refreshWithCurrentState();
  }
};

const isMoneyRealization = computed(
    () => salesStore.saleData?.type.code === SALE_TYPES.MONEY_REALIZATION
);
const isLeasingTransfer = computed(
    () => salesStore.saleData?.type.code === SALE_TYPES.LEASING_TRANSFER
);

const handleCreateSale = async (saleType: string): Promise<boolean> => {
  try {
    const success = await openCreateSale(saleType);

    if (success) {
      return true;
    } else {
      showError('Не удалось создать сделку');
      return false;
    }
  } catch (error) {
    console.error('Ошибка при создании сделки:', error);
    showError(`Ошибка при создании сделки: ${error.message}`);
    return false;
  }
};

const handleEditSale = async (): Promise<boolean> => {
  try {
    const success = await openEditSale();
    if (success) {
      return true;
    } else {
      showError('Не удалось обновить сделку');
      return false;
    }
  } catch (error) {
    console.error('Ошибка при обновлении сделки:', error);
    showError(`Ошибка при обновлении сделки: ${error.message}`);
    return false;
  }
};

const finalizeStatusChange = async (newStatusValue: string) => {
  try {
    await store.updateStatusCode(newStatusValue);
    currentStatusValue.value = newStatusValue;
    emit('update:value', newStatusValue);
    await refreshStockData();
    showSuccessSnackbar.value = true;
  } catch (error) {
    console.error('Ошибка при обновлении статуса:', error);
    showError(`Ошибка при обновлении статуса: ${error.message}`);
    throw error;
  }
};

const handleStatusChange = async (newValue: string) => {
  if (!newValue || newValue === currentStatusValue.value) return;

  const selectedStatus = store.getStatusByName(newValue);
  const isTargetReserve = selectedStatus?.code === SeizedPropertyStatus.Reserved;
  const isLeavingReserve = isReserveStatus(currentStatusValue.value) && !isTargetReserve;

  if (isTargetReserve && !isReserveStatus(currentStatusValue.value)) {
    emit('reserve-status-requested', newValue);
    cancelStatusChange();
    return;
  }

  if (isLeavingReserve && hasActiveReserve.value) {
    pendingStatus.value = newValue;
    showReserveCloseDialog.value = true;
    return;
  }

  const actionCode = selectedStatus?.action?.code;

  const saleActions = {
    leasing: {
      type: SALE_TYPES.LEASING_TRANSFER,
      shouldCreate: () =>
          (salesStore.hasSaleData && isMoneyRealization.value) || !salesStore.hasSaleData,
      shouldEdit: () => salesStore.hasSaleData && isLeasingTransfer.value,
    },
    sale: {
      type: SALE_TYPES.MONEY_REALIZATION,
      shouldCreate: () =>
          (salesStore.hasSaleData && isLeasingTransfer.value) || !salesStore.hasSaleData,
      shouldEdit: () => salesStore.hasSaleData && isMoneyRealization.value,
    },
  };

  const action =
      actionCode && actionCode in saleActions
          ? saleActions[actionCode as keyof typeof saleActions]
          : undefined;

  if (action) {
    if (!isSaleTypeModalEnabled) {
      pendingStatus.value = newValue;
      showConfirmDialog.value = true;
      return;
    }

    let success = false;

    if (action.shouldCreate()) {
      success = await handleCreateSale(action.type);
    } else if (action.shouldEdit()) {
      success = await handleEditSale();
    }

    if (!success) {
      cancelStatusChange();
      return;
    }

    await finalizeStatusChange(newValue);
  } else {
    pendingStatus.value = newValue;
    showConfirmDialog.value = true;
  }
};

const cancelStatusChange = () => {
  showConfirmDialog.value = false;
  currentStatusValue.value = props.value;
  selectKey.value++;
};

const cancelReserveClose = () => {
  showReserveCloseDialog.value = false;
  currentStatusValue.value = props.value;
  selectKey.value++;
};

const confirmReserveClose = async () => {
  try {
    isClosingReserve.value = true;

    const seizedPropertyUid = store.currentUid;
    if (!seizedPropertyUid) {
      showError('Не удалось определить объект для закрытия резерва');
      cancelReserveClose();
      return;
    }

    const closeSuccess = await editReserveStore.closeReserveSilently([seizedPropertyUid]);

    if (!closeSuccess) {
      showError('Не удалось закрыть резерв');
      cancelReserveClose();
      return;
    }

    await finalizeStatusChange(pendingStatus.value);
    // ✅ **КЛЮЧЕВОЕ ИЗМЕНЕНИЕ ЗДЕСЬ:** Теперь мы обновляем резервы в обоих случаях
    if (seizedPropertyUid) {
      await reservesStore.loadAllReservesData(seizedPropertyUid);
    }
    showReserveCloseDialog.value = false;
  } catch (error) {
    const message =
        error instanceof Error
            ? error.message
            : 'Произошла ошибка при закрытии резерва и изменении статуса';
    showError(message);
    cancelReserveClose();
  } finally {
    isClosingReserve.value = false;
  }
};

const confirmStatusChange = async () => {
  try {
    await finalizeStatusChange(pendingStatus.value);
    // ✅ **И ЗДЕСЬ:** Добавляем тот же вызов для консистентности
    if (store.currentUid) {
      await reservesStore.loadAllReservesData(store.currentUid);
    }
    showConfirmDialog.value = false;
  } catch (error) {
    const message =
        error instanceof Error ? error.message : 'Произошла ошибка при изменении статуса';
    showError(message);
    currentStatusValue.value = props.value;
    selectKey.value++;
  }
};

defineExpose({
  finalizeStatusChange
});

watch(
    () => props.value,
    newValue => {
      currentStatusValue.value = newValue;
    },
    { deep: true }
);
</script>

<style lang="sass" scoped>
.status-select
  :deep(.v-field)
    padding: 0
    border: none
    background: transparent
    box-shadow: none

  :deep(.v-field__input)
    padding: 0
    min-height: unset

  :deep(.v-field__append-inner)
    padding: 0
    margin-left: 8px

:deep(.v-select__selections)
  min-width: fit-content

:deep(.v-select.v-text-field input)
  display: none
</style>