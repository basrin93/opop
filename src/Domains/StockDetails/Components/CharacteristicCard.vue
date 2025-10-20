<template>
  <div class="characteristic-card" v-if="shouldShowCard">
    <div class="card-content">
      <div class="card-label">{{ label }}</div>
      <div class="card-value" :class="valueClass">
        <Tags v-if="isTags" :tags="value" />

        <StatusEditor
            v-else-if="isStatus && canEditStatus"
            ref="statusEditorRef"
            :value="value"
            @update:value="newValue => emit('update:value', newValue)"
            @reserve-status-requested="handleReserveStatusRequested"
        />
        <ResponsibleEditor v-else-if="isResponsible" :value="value" />

        <StatusBadge v-else-if="isStatusDisplay" :label="value" :use-dynamic-styles="true" />
        <StatusBadge
            v-else-if="isStatus && !canEditStatus"
            :label="value"
            :use-dynamic-styles="true"
        />
        <span v-else class="value-text">{{ value }}</span>
      </div>
    </div>

    <AddReserveModal
        v-if="isStatus && canEditStatus"
        :value="showAddReserveModal"
        :seized-property-uids="[seizedPropertyUid]"
        @input="showAddReserveModal = $event"
        @reserve-created="handleReserveCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, getCurrentInstance } from 'vue';
import StatusBadge from '@/Domains/Stock/Components/StatusBadge.vue';
import StatusEditor from './Components/StatusEditor.vue';
import ResponsibleEditor from './Components/ResponsibleEditor.vue';
import Tags from '@/components/ui/Tags.vue';
import AddReserveModal from './Reserve/AddReserveModal.vue';
import { usePermissions } from '@/composables/Permissions/usePermissions';
import { useReservesStore } from '@/Domains/StockDetails/Stores/Reserve/useReservesStore';
import { useReservesTimelineStore } from '@/Domains/StockDetails/Stores/Reserve/ReservesTimelineStore';

interface Props {
  label: string;
  value: string | string[] | any;
}

const props = defineProps<Props>();
const emit = defineEmits(['update:value']);

const instance = getCurrentInstance();
const { can } = usePermissions();
const reservesStore = useReservesStore();
const timelineStore = useReservesTimelineStore();

const statusEditorRef = ref(null);
const showAddReserveModal = ref(false);

const canViewTitle = computed(() => can('card_sp:title:view'));
const canEditStatus = computed(() => can('card_sp:title:field_status:edit'));
const isStatus = computed(() => props.label === 'Статус');
const isResponsible = computed(() => props.label === 'Ответственный');
const isTags = computed(() => props.label === 'Теги' || props.label === 'Tags');
const isStatusDisplay = computed(
    () => props.label.toLowerCase().includes('статус') && !isStatus.value
);

const seizedPropertyUid = computed(() => instance?.proxy.$route.query.uid as string);

const isTitleField = computed(() => isStatus.value || isResponsible.value);

const isTagsEnabled = computed(() => {
  return window.SERVICE_ENVS?.FEATURES?.TAGS_COLUMN === true;
});

const shouldShowCard = computed(() => {
  if (isTags.value) {
    return isTagsEnabled.value;
  }
  return true;
});

const valueClass = computed(() => {
  const classes = ['value-container'];

  if (isStatusDisplay.value || isTags.value) return classes;

  if (isStatus.value && !canEditStatus.value) {
    const statusClassMap = {
      'Расторгнут, изъят': 'value-success',
      'Расторгнут, не изъят': 'value-danger',
    };

    const statusClass = statusClassMap[props.value as keyof typeof statusClassMap];
    if (statusClass) classes.push(statusClass);
  }

  return classes;
});

const handleReserveStatusRequested = (newStatusValue: string) => {
  console.log('🎉 handleReserveStatusRequested получен:', newStatusValue);
  showAddReserveModal.value = true;
};

const handleReserveCreated = async () => {
  console.log('✅ Резерв создан, закрываем модалку и обновляем данные');
  showAddReserveModal.value = false;
  await reservesStore.loadAllReservesData(seizedPropertyUid.value);
  await timelineStore.refreshQuickInfo();
};
</script>

<style lang="sass" scoped>
.characteristic-card
  background: $alfa_friendly_white
  border: 1px solid $alfa_friendly_background_light
  border-radius: 8px
  padding: 12px

  .card-content
    display: flex
    flex-direction: column
    justify-content: space-between
    gap: 6px
    height: 100%

  .card-label
    font-size: 13px
    color: $alfa_friendly_background_hard
    font-weight: 600
    text-transform: uppercase
    background: $alfa_friendly_background_light
    padding: 4px 0
    border-radius: 4px
    display: inline-block

  .card-value
    @include flex-col
    gap: 4px

    .value-text
      font-size: 14px
      color: $alfa_friendly_background_hard
      font-weight: 500
      line-height: 1.4
      text-wrap-style: balance

    &.value-success
      .value-text
        background: $alfa_friendly_succes
        color: $alfa_friendly_white
        padding: 6px 10px
        border-radius: 6px
        font-weight: 500

    &.value-danger
      .value-text
        background: $alfa_friendly_red
        color: $alfa_friendly_white
        padding: 6px 10px
        border-radius: 6px
        font-weight: 500

.v-text-field
  padding: 0
  margin: 0
</style>