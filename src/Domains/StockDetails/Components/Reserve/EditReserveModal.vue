<template>
  <v-dialog :value="value" max-width="500px" @input="$emit('input', $event)">
    <v-card>
      <v-card-title class="modal-header">
        <span class="title">Редактировать резерв</span>
        <v-btn icon @click="closeModal">
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-card-title>

      <v-card-text class="modal-content">
        <v-form ref="formRef" v-model="formValid">
          <div class="form-field">
            <label class="field-label">Ответственный по резерву *</label>
            <UserSelector
                v-model="store.selectedUserId"
                :rules="[validations.required]"
                placeholder="Выберите пользователя"
            />
          </div>

          <div class="form-field">
            <label class="field-label">Период резерва</label>
            <div class="date-display">
              {{ formatDateRange(reserve?.start_date, reserve?.end_date) }}
            </div>
          </div>
        </v-form>
      </v-card-text>

      <v-card-actions class="modal-actions">
        <v-btn class="extend-btn" variant="outlined" @click="handleExtend">Продлить</v-btn>
        <v-btn class="close-btn" variant="outlined" @click="handleClose">Завершить</v-btn>
        <v-spacer />
        <v-btn class="cancel-btn" @click="closeModal" :disabled="store.isProcessing">Отмена</v-btn>
        <v-btn
            class="save-btn"
            @click="handleSave"
            :loading="store.isUpdating"
            :disabled="!store.hasChanges"
        >
          Сохранить
        </v-btn>
      </v-card-actions>
    </v-card>

    <v-dialog v-model="store.showConfirmModal" max-width="400px" persistent>
      <v-card>
        <v-card-title>Подтверждение изменений</v-card-title>
        <v-card-text>Вы действительно хотите изменить ответственного пользователя?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="store.closeConfirmModal">Отмена</v-btn>
          <v-btn class="confirm-btn" @click="confirmUserChange" :loading="store.isUpdating">
            Подтвердить
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="store.showExtendModal" max-width="400px" persistent>
      <v-card>
        <v-card-title>Подтверждение продления</v-card-title>
        <v-card-text>Вы действительно хотите продлить резерв?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="store.closeExtendModal">Отмена</v-btn>
          <v-btn color="success" @click="confirmExtend" :loading="store.isExtending">
            Подтвердить
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="store.showCloseModal" max-width="400px" persistent>
      <v-card>
        <v-card-title>Подтверждение завершения</v-card-title>
        <v-card-text>Вы действительно хотите завершить резерв?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="store.closeCloseModal">Отмена</v-btn>
          <v-btn class="confirm-btn" @click="confirmClose" :loading="store.isClosing">
            Подтвердить
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <ReserveResultModal
        v-model="store.showResultModal"
        :result="store.updateResult"
        @success="handleResultSuccess"
    />
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, watch, nextTick, PropType } from 'vue';
import { useEditReserveStore } from '@/Domains/StockDetails/Stores/Reserve/EditReserveStore';
import ReserveResultModal from './shared/ReserveResultModal.vue';
import UserSelector from '@/components/ui/Searchbar/UserSelector.vue';
import validations from '@/common/validations';
import { shortDate } from '@/common/formatters';

// Interfaces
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

// Props & Emits
const props = defineProps({
  value: {
    type: Boolean,
    required: true,
  },
  reserve: {
    type: Object as PropType<Reserve | null>,
    default: null,
  },
  seizedPropertyUid: {
    type: String,
    default: '',
  },
  seizedPropertyUids: {
    type: Array as PropType<string[]>,
    default: () => [],
  },
});

const emit = defineEmits<{
  (e: 'input', value: boolean): void;
  (e: 'reserve-updated'): void;
}>();

// Store and Refs
const store = useEditReserveStore();
const formRef = ref<any>(null);
const formValid = ref(false);

// Methods
const formatDateRange = (startDate?: string, endDate?: string): string => {
  if (!startDate || !endDate) return 'Не указан';
  return `${shortDate(startDate)} - ${shortDate(endDate)}`;
};

const resetForm = async () => {
  formValid.value = false;
  await nextTick();
  if (formRef.value) {
    formRef.value.resetValidation();
  }
};

const closeModal = async () => {
  store.reset();
  await resetForm();
  emit('input', false);
};

const handleResultSuccess = () => {
  emit('reserve-updated');
  closeModal();
};

const handleSave = () => {
  if (!store.hasChanges) {
    closeModal();
    return;
  }
  store.openConfirmModal();
};

const handleExtend = () => store.openExtendModal();
const handleClose = () => store.openCloseModal();
const confirmUserChange = async () => await store.updateReserveUser();
const confirmExtend = async () => await store.extendReserve();
const confirmClose = async () => await store.closeReserve();

// Watchers
watch(
    () => props.value,
    async newValue => {
      if (newValue) {
        const uids =
            props.seizedPropertyUids.length > 0 ? props.seizedPropertyUids : [props.seizedPropertyUid];
        store.initializeReserve(props.reserve, uids);
        await resetForm();
      }
    }
);
</script>

<style lang="sass" scoped>
.modal-header
  display: flex
  justify-content: space-between
  align-items: center
  padding: 16px 20px
  border-bottom: 1px solid $alfa_friendly_background_light

  .title
    font-size: 18px
    font-weight: 500
    color: $alfa_friendly_background_hard

.modal-content
  padding: 20px

.form-field
  margin-bottom: 20px

.field-label
  display: block
  font-size: 14px
  font-weight: 500
  color: $alfa_friendly_background_hard
  margin-bottom: 8px

.date-display
  padding: 8px 12px
  background: $alfa_friendly_background_light
  border-radius: 4px
  color: $alfa_friendly_background_medium
  font-size: 14px

.modal-actions
  padding: 16px 20px
  border-top: 1px solid $alfa_friendly_background_light

.confirm-btn,
.extend-btn,
.close-btn
  background-color: $alfa_friendly_background_hard !important
  color: white !important

  &:before
    background-color: transparent !important

  &.v-btn:not(.v-btn--flat):not(.v-btn--text):not(.v-btn--outlined)
    background-color: $alfa_friendly_background_hard !important

.cancel-btn
  border: 1px solid rgba(0, 0, 0, 0.12)
  background-color: transparent
  color: $alfa_friendly_background_hard
</style>