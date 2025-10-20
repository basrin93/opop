<template>
  <v-dialog
      :value="value"
      @input="$emit('input', $event)"
      max-width="400"
      persistent
  >
    <v-card>
      <v-card-title class="text-h6">
        Уведомление
      </v-card-title>

      <v-card-text>
        В отчете более 7 000 записей, он будет разбит на несколько файлов.
        Для получения всех записей в одном файле обратитесь в поддержку.
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn
            color="primary"
            @click="handleOk"
        >
          Ок
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
interface Props {
  value: boolean;
}

defineProps<Props>();
const emit = defineEmits<{
  (e: 'input', value: boolean): void;
  (e: 'confirm'): void;
}>();

function handleOk() {
  emit('confirm');
  emit('input', false);
}
</script>