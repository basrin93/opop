<template>
  <v-dialog :value="value" max-width="500px" @input="$emit('input', $event)">
    <v-card>
      <v-card-title>
        <v-icon :color="resultSuccess ? 'success' : 'error'" class="mr-2">
          {{ resultSuccess ? 'mdi-check-circle' : 'mdi-alert-circle' }}
        </v-icon>
        Результат операции
      </v-card-title>
      <v-card-text>
        <div v-if="result">
          <p><strong>Обработано:</strong> {{ result.all }}</p>
          <p><strong>Успешно:</strong> {{ result.successed }}</p>
          <p><strong>Ошибок:</strong> {{ result.failed }}</p>

          <div v-if="result.report?.length" class="mt-4">
            <h4>Детали:</h4>
            <div v-for="item in result.report" :key="item.vin" class="report-item">
              <strong>{{ item.vin }}:</strong> {{ item.message }}
            </div>
          </div>
        </div>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn @click="closeModal">Закрыть</v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, PropType } from 'vue';

interface CreateReserveResponse {
  all: number;
  successed: number;
  failed: number;
  report?: Array<{ vin: string; message: string }>;
}

const props = defineProps({
  value: {
    type: Boolean,
    required: true,
  },
  result: {
    type: Object as PropType<CreateReserveResponse>,
    default: null,
  },
});

const emit = defineEmits<{
  input: [value: boolean];
  success: [];
}>();

const resultSuccess = computed(() => {
  return props.result && props.result.successed > 0;
});

const closeModal = () => {
  if (resultSuccess.value) {
    emit('success');
  }
  emit('input', false);
};
</script>

<style lang="sass" scoped>
.report-item
  padding: 8px 0
  border-bottom: 1px solid $alfa_friendly_background_light

  &:last-child
    border-bottom: none
</style>
