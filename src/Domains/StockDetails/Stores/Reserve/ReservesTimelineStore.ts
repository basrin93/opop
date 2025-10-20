import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

interface ReserveResponsibleUser {
  responsibleUid: string;
  responsibleName: string;
}

interface Reserve {
  uid: string;
  reserve_responsible_user: ReserveResponsibleUser | null;
  start_date: string;
  end_date: string;
  closed_by: string | null;
  duration: number;
}

interface ReserveChange {
  startDate: string;
  endDate: string;
  reserveResponsibleUser: {
    reserveResponsibleUserId: string;
    reserveResponsibleUserName: string;
  };
}

export const useReservesTimelineStore = defineStore('reservesTimeline', () => {
  const reserves = ref<Reserve[]>([]);
  const reservesChanges = ref<ReserveChange[]>([]);
  const isLoading = ref(false);
  const isLoadingChanges = ref(false);

  const allReserves = computed(() => {
    const normalizedChanges = reservesChanges.value.map((change, index) => ({
      uid: `change-${index}-${change.startDate}-${change.endDate}-${change.reserveResponsibleUser.reserveResponsibleUserId}`,
      reserve_responsible_user: {
        responsibleUid: change.reserveResponsibleUser.reserveResponsibleUserId,
        responsibleName: change.reserveResponsibleUser.reserveResponsibleUserName,
      },
      start_date: change.startDate,
      end_date: change.endDate,
      closed_by: null,
      duration: 0,
    }));

    return [...reserves.value, ...normalizedChanges];
  });

  const sortedAllReserves = computed(() => {
    return [...allReserves.value].sort((a, b) => {
      const isActiveA = isActiveReserve(a);
      const isActiveB = isActiveReserve(b);

      if (isActiveA && !isActiveB) return -1;
      if (!isActiveA && isActiveB) return 1;

      return new Date(b.start_date).getTime() - new Date(a.start_date).getTime();
    });
  });

  const activeReserve = computed(() => {
    return reserves.value.find(reserve => isActiveReserve(reserve)) || null;
  });

  const reservesCount = computed(() => allReserves.value.length);

  const setReserves = (newReserves: Reserve[]) => {
    reserves.value = newReserves;
  };

  const setReservesChanges = (changes: ReserveChange[]) => {
    reservesChanges.value = changes;
  };

  const setLoading = (loading: boolean) => {
    isLoading.value = loading;
  };

  const setLoadingChanges = (loading: boolean) => {
    isLoadingChanges.value = loading;
  };

  const isActiveReserve = (reserve: Reserve): boolean => {
    const today = new Date();
    const startDate = new Date(reserve.start_date);
    const endDate = new Date(reserve.end_date);
    return today >= startDate && today <= endDate && !reserve.closed_by;
  };

  const formatDateRange = (startDate: string, endDate: string): string => {
    const start = new Date(startDate).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const end = new Date(endDate).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    return `${start} - ${end}`;
  };

  const calculateDuration = (startDate: string, endDate: string): string => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return '1 день';
    if (diffDays < 5) return `${diffDays} дня`;
    return `${diffDays} дней`;
  };

  const getReservesCountText = (count: number): string => {
    if (count === 1) return 'резерв';
    if (count < 5) return 'резерва';
    return 'резервов';
  };

  const refreshQuickInfo = async () => {
    const characteristicsStore = await import('@/Domains/StockDetails/Stores/characteristics');
    await characteristicsStore.useCharacteristicsStore().refreshPropertyState();
  };

  const reset = () => {
    reserves.value = [];
    reservesChanges.value = [];
    isLoading.value = false;
    isLoadingChanges.value = false;
  };

  return {
    reserves,
    reservesChanges,
    isLoading,
    isLoadingChanges,
    allReserves,
    sortedAllReserves,
    activeReserve,
    reservesCount,
    setReserves,
    setReservesChanges,
    setLoading,
    setLoadingChanges,
    isActiveReserve,
    formatDateRange,
    calculateDuration,
    getReservesCountText,
    refreshQuickInfo,
    reset,
  };
});
