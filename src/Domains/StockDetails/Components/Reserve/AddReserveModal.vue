<template>
  <v-dialog :value="value" max-width="500px" @input="$emit('input', $event)">
    <v-card>
      <v-card-title class="modal-header">
        <span class="title">Добавить резерв</span>
        <v-btn icon size="small" @click="closeModal">
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-card-title>

      <v-card-text class="modal-content">
        <v-form ref="formRef" v-model="formValid">
          <div class="form-field">
            <label class="field-label">Ответственный по резерву *</label>
            <UserSelector
              v-model="store.selectedUserId"
              placeholder="Выберите пользователя"
              :rules="[validations.required]"
            />
          </div>

          <div class="form-field">
            <label class="field-label">Период резерва</label>
            <div class="date-display">
              <p><strong>Дата начала:</strong> {{ shortDate(store.currentDate) }}</p>
              <p><strong>Дата окончания:</strong> {{ shortDate(store.endDate) }}</p>
            </div>
          </div>
        </v-form>
      </v-card-text>

      <v-card-actions class="modal-actions">
        <v-spacer />
        <v-btn class="cancel-btn" @click="closeModal" :disabled="store.isCreating">Отмена</v-btn>
        <v-btn
          class="save-btn"
          @click="handleCreate"
          :loading="store.isCreating"
          :disabled="!store.selectedUserId"
        >
          Сохранить
        </v-btn>
      </v-card-actions>
    </v-card>

    <ReserveResultModal
      v-model="store.showResultModal"
      :result="store.createResult"
      @success="handleResultSuccess"
    />
  </v-dialog>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import { useCreateReserveStore } from '@/Domains/StockDetails/Stores/Reserve/CreateReserveStore';
import ReserveResultModal from './shared/ReserveResultModal.vue';
import UserSelector from '@/components/ui/Searchbar/UserSelector.vue';
import validations from '@/common/validations';
import { shortDate } from '@/common/formatters';

// --- CHANGED: Интерфейс Props обновлен для приема массива ---
interface Props {
  value: boolean;
  seizedPropertyUids: string[];
}

// --- CHANGED: Добавлен withDefaults для props ---
const props = withDefaults(defineProps<Props>(), {
  seizedPropertyUids: () => [],
});

const emit = defineEmits<{
  input: [value: boolean];
  'reserve-created': [];
}>();

const store = useCreateReserveStore();
const formRef = ref(null);
const formValid = ref(false);

const resetForm = async () => {
  formValid.value = false;
  await nextTick();
  if (formRef.value) {
    formRef.value.resetValidation();
  }
};

const closeModal = async () => {
  // --- CHANGED: Используется полный сброс стора ---
  store.fullReset();
  await resetForm();
  emit('input', false);
};

const handleResultSuccess = () => {
  emit('reserve-created');
  closeModal();
};

const handleCreate = async () => {
  // Теперь эта функция просто инициирует создание резерва.
  // Событие 'reserve-created' будет вызвано в handleResultSuccess
  // после закрытия модального окна с результатами.
  await store.createReserve();
};

watch(
  () => props.value,
  async newValue => {
    // --- CHANGED: Логика инициализации адаптирована под массив ---
    if (newValue && props.seizedPropertyUids.length > 0) {
      store.initialize(props.seizedPropertyUids);
    }
    if (!newValue) {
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
  padding: 12px
  background: $alfa_friendly_background_light
  border-radius: 4px

  p
    margin: 4px 0
    color: $alfa_friendly_background_hard

.modal-actions
  padding: 16px 20px
  border-top: 1px solid $alfa_friendly_background_light

  &:before
    background-color: transparent !important

  &.v-btn:not(.v-btn--flat):not(.v-btn--text):not(.v-btn--outlined)
    background-color: $alfa_friendly_background_hard !important

.cancel-btn
  border: 1px solid rgba(0, 0, 0, 0.12)
  background-color: transparent
  color: $alfa_friendly_background_hard
</style>
