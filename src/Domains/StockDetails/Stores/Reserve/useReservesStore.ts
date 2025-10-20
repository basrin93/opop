import { defineStore } from 'pinia';
import { ref } from 'vue';
import ReservesService, {
  type Reserve,
} from '@/Domains/StockDetails/API/Reserve/GetReservesService';
import ReservesChangesService, {
  type ReserveChange,
} from '@/Domains/StockDetails/API/Reserve/ReservesChangesService';
import { useNotifications } from '@/common/useNotifications';

interface NormalizedReserve {
  uid: string;
  start_date: string;
  end_date: string;
  duration: number;
  reserve_responsible: {
    reserveResponsibleUserId: string;
    reserveResponsibleUserName: string;
  };
  closed_by: null;
}

export const useReservesStore = defineStore('reserves', () => {
  const { showErrorNotification } = useNotifications();

  const reserves = ref<NormalizedReserve[]>([]);
  const reservesChanges = ref<ReserveChange[]>([]);
  const isLoading = ref(false);
  const isLoadingChanges = ref(false);

  const normalizeReserve = (reserve: Reserve): NormalizedReserve => {
    return {
      uid: reserve.uid,
      start_date: reserve.start_date,
      end_date: reserve.end_date,
      duration: reserve.duration,
      reserve_responsible: {
        reserveResponsibleUserId: reserve.responsible.uid,
        reserveResponsibleUserName: reserve.responsible.name,
      },
      closed_by: null,
    };
  };

  const loadReserves = async (seizedPropertyUid: string) => {
    if (!seizedPropertyUid) {
      reserves.value = [];
      return;
    }

    if (isLoading.value) {
      return;
    }

    try {
      isLoading.value = true;
      const data = await ReservesService.fetchReserves(seizedPropertyUid);
      reserves.value = Array.isArray(data) ? data.map(normalizeReserve) : [];
    } catch (error) {
      showErrorNotification('Ошибка загрузки резервов');
      reserves.value = [];
    } finally {
      isLoading.value = false;
    }
  };

  const loadReservesChanges = async (seizedPropertyUid: string) => {
    if (!seizedPropertyUid) {
      reservesChanges.value = [];
      return;
    }

    if (isLoadingChanges.value) {
      return;
    }

    try {
      isLoadingChanges.value = true;
      const data = await ReservesChangesService.fetchReservesChanges(seizedPropertyUid);
      reservesChanges.value = Array.isArray(data) ? data : [];
    } catch (error) {
      showErrorNotification('Ошибка загрузки истории резервов');
      reservesChanges.value = [];
    } finally {
      isLoadingChanges.value = false;
    }
  };

  const loadAllReservesData = async (seizedPropertyUid: string) => {
    await Promise.all([loadReserves(seizedPropertyUid), loadReservesChanges(seizedPropertyUid)]);
  };

  const clearReserves = () => {
    reserves.value = [];
    reservesChanges.value = [];
  };

  return {
    reserves,
    reservesChanges,
    isLoading,
    isLoadingChanges,
    loadReserves,
    loadReservesChanges,
    loadAllReservesData,
    clearReserves,
  };
});