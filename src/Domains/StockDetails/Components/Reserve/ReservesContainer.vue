<template>
  <div>
    <ReservesTimeline
      @add-reserve="handleAddReserve"
      @edit-reserve="handleEditReserve"
    />

    <AddReserveModal
      :value="showAddReserveModal"
      :seized-property-uids="[seizedPropertyUid]"
      @input="showAddReserveModal = $event"
      @reserve-created="handleReserveCreated"
    />

    <EditReserveModal
      :value="showEditReserveModal"
      :reserve="selectedReserve"
      :seized-property-uids="[seizedPropertyUid]"
      @input="showEditReserveModal = $event"
      @reserve-updated="handleReserveUpdated"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, getCurrentInstance, computed } from 'vue';
import ReservesTimeline from './ReservesTimeline.vue';
import AddReserveModal from './AddReserveModal.vue';
import EditReserveModal from './EditReserveModal.vue';
import { useReservesStore } from '@/Domains/StockDetails/Stores/Reserve/useReservesStore';
import { useReservesTimelineStore } from '@/Domains/StockDetails/Stores/Reserve/ReservesTimelineStore';
import { type Reserve } from '@/Domains/StockDetails/API/Reserve/GetReservesService';
import { useNotifications } from '@/common/useNotifications';

const instance = getCurrentInstance();
const { showErrorNotification } = useNotifications();
const reservesStore = useReservesStore();
const timelineStore = useReservesTimelineStore();

const showAddReserveModal = ref(false);
const showEditReserveModal = ref(false);
const selectedReserve = ref<Reserve | null>(null);

const seizedPropertyUid = computed(() => instance?.proxy.$route.query.uid as string);

const handleAddReserve = () => {
  if (!seizedPropertyUid.value) {
    showErrorNotification('Не удалось получить идентификатор объекта');
    return;
  }

  console.log('🔄 Открываем модалку добавления');
  showAddReserveModal.value = true;
};

const handleEditReserve = (reserve: Reserve) => {
  console.log('🔄 Открываем модалку редактирования', reserve);
  selectedReserve.value = reserve;
  showEditReserveModal.value = true;
};

const handleReserveCreated = async () => {
  showAddReserveModal.value = false;
  await reservesStore.loadAllReservesData(seizedPropertyUid.value);
  await timelineStore.refreshQuickInfo();
};

const handleReserveUpdated = async () => {
  showEditReserveModal.value = false;
  selectedReserve.value = null;
  await reservesStore.loadAllReservesData(seizedPropertyUid.value);
  await timelineStore.refreshQuickInfo();
};

onMounted(() => {
  reservesStore.loadAllReservesData(seizedPropertyUid.value);
});
</script>
