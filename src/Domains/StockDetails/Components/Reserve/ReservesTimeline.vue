<template>
  <div class="reserves-timeline">
    <AccessRestricted
        v-if="!canViewReserves"
        title="Доступ ограничен"
        message="У вас нет прав для просмотра резервов. Для получения доступа обратитесь к руководителю."
    />

    <template v-else>
      <div class="timeline-header">
        <h3 class="timeline-title">История резерва</h3>
        <div class="header-actions">
          <div v-if="reservesCount" class="reserves-count">
            {{ reservesCount }} {{ getReservesCountText(reservesCount) }}
          </div>
          <v-btn
              v-if="activeReserve"
              color="primary"
              :disabled="!canEditReserves"
              :class="{ 'disabled-button': !canEditReserves }"
              @click="handleEditReserve"
          >
            <v-icon left>{{ canEditReserves ? 'mdi-pencil' : 'mdi-lock' }}</v-icon>
            Редактировать
          </v-btn>
          <v-btn
              v-else
              color="primary"
              :disabled="!canCreateReserves"
              :class="{ 'disabled-button': !canCreateReserves }"
              @click="handleAddReserve"
          >
            <v-icon left>{{ canCreateReserves ? 'mdi-plus' : 'mdi-lock' }}</v-icon>
            Добавить резерв
          </v-btn>
        </div>
      </div>

      <div v-if="reservesStore.isLoading || reservesStore.isLoadingChanges" class="timeline-loading">
        <v-progress-circular indeterminate color="primary" />
      </div>

      <div v-else-if="!reservesCount" class="timeline-empty">
        <v-icon size="48" color="grey lighten-1">mdi-bookmark-outline</v-icon>
        <p>Резервы отсутствуют</p>
      </div>

      <div v-else class="timeline-container">
        <div
            v-for="(reserve, index) in sortedAllReserves"
            :key="reserve.uid || index"
            class="timeline-item"
            :class="{ active: isActiveReserve(reserve), closed: isClosedReserve(reserve) }"
        >
          <div class="timeline-dot">
            <v-icon :color="getReserveIconColor(reserve)" size="16">
              mdi-bookmark
            </v-icon>
          </div>

          <div class="timeline-content">
            <div class="reserve-card">
              <div class="reserve-header">
                <div class="reserve-dates">
                  <v-icon size="16" color="grey darken-1">mdi-calendar-range</v-icon>
                  {{ formatDateRange(reserve.start_date, reserve.end_date) }}
                </div>
                <v-chip
                    v-if="isActiveReserve(reserve)"
                    size="small"
                    color="success"
                    variant="flat"
                >
                  Активный
                </v-chip>
                <v-chip
                    v-else-if="isClosedReserve(reserve)"
                    size="small"
                    color="grey"
                    variant="flat"
                >
                  Закрыт
                </v-chip>
              </div>

              <div class="reserve-user">
                <span class="user-label">Ответственный по резерву:</span>
                <span class="user-name">
                  {{ reserve.reserve_responsible?.reserveResponsibleUserName || 'Не указан' }}
                </span>
              </div>

              <div class="reserve-duration">
                {{ formatDuration(reserve.duration) }}
              </div>
            </div>
          </div>

          <div v-if="index < sortedAllReserves.length - 1" class="timeline-line"></div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useReservesStore } from '@/Domains/StockDetails/Stores/Reserve/useReservesStore';
import { usePermissions } from '@/composables/Permissions/usePermissions';
import AccessRestricted from '@/components/ui/banners/AccessRestricted.vue';

const emit = defineEmits<{
  'add-reserve': [];
  'edit-reserve': [reserve: any];
}>();

const reservesStore = useReservesStore();
const { can } = usePermissions();

const canViewReserves = computed(() => can('card_sp:reserves:view'));
const canCreateReserves = computed(() => can('card_sp:reserves:create'));
const canEditReserves = computed(() => can('card_sp:reserves:edit'));

const allReserves = computed(() => {
  const normalizedChanges = reservesStore.reservesChanges.map((change, index) => ({
    uid: `change-${index}-${change.startDate}-${change.endDate}`,
    reserve_responsible: {
      reserveResponsibleUserId: change.reserveResponsibleUser.reserveResponsibleUserId,
      reserveResponsibleUserName: change.reserveResponsibleUser.reserveResponsibleUserName,
    },
    start_date: change.startDate,
    end_date: change.endDate,
    closed_by: null,
    duration: 0,
  }));

  return [...reservesStore.reserves, ...normalizedChanges];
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
  return reservesStore.reserves.find(reserve => isActiveReserve(reserve)) || null;
});

const reservesCount = computed(() => allReserves.value.length);

const isClosedReserve = (reserve: any): boolean => {
  return reserve.duration === null;
};

const isActiveReserve = (reserve: any): boolean => {
  if (isClosedReserve(reserve)) {
    return false;
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDate = new Date(reserve.start_date);
  startDate.setHours(0, 0, 0, 0);

  const endDate = new Date(reserve.end_date);
  endDate.setHours(23, 59, 59, 999);

  return today >= startDate && today <= endDate;
};

const getReserveIconColor = (reserve: any): string => {
  if (isActiveReserve(reserve)) return 'success';
  if (isClosedReserve(reserve)) return 'grey';
  return 'primary';
};

const formatDateRange = (startDate: string, endDate: string): string => {
  const start = new Date(startDate + 'T00:00:00');
  const end = new Date(endDate + 'T00:00:00');

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  return `${formatDate(start)} - ${formatDate(end)}`;
};

const formatDuration = (days: number | null): string => {
  if (days === null) {
    return 'Резерв закрыт';
  }
  return `Дней в резерве: ${days}`;
};

const getReservesCountText = (count: number): string => {
  if (count === 1) return 'резерв';
  if (count < 5) return 'резерва';
  return 'резервов';
};

const handleAddReserve = () => {
  if (!canCreateReserves.value) return;
  emit('add-reserve');
};

const handleEditReserve = () => {
  if (!canEditReserves.value || !activeReserve.value) return;
  emit('edit-reserve', activeReserve.value);
};
</script>

<style lang="sass" scoped>
.reserves-timeline
  padding: 20px

.timeline-header
  display: flex
  justify-content: space-between
  align-items: center
  margin-bottom: 24px

.header-actions
  display: flex
  align-items: center
  gap: 16px

.timeline-title
  font-size: 18px
  font-weight: 500
  color: $alfa_friendly_background_hard
  margin: 0

.reserves-count
  font-size: 14px
  color: $alfa_friendly_background_medium
  font-weight: 400

.disabled-button
  opacity: 0.5
  cursor: not-allowed

.timeline-loading,
.timeline-empty
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  padding: 40px 20px
  color: $alfa_friendly_background_medium
  gap: 16px

  span, p
    font-size: 14px
    margin: 0

.timeline-container
  position: relative
  max-height: calc(75vh - 200px)
  overflow-y: auto
  @include thin-scrollbar

.timeline-item
  position: relative
  display: flex
  align-items: flex-start
  margin-bottom: 20px

  &:last-child
    margin-bottom: 0

.timeline-dot
  flex-shrink: 0
  width: 32px
  height: 32px
  border-radius: 50%
  background: $alfa_friendly_background_ultra_light
  border: 2px solid $alfa_friendly_background_light
  display: flex
  align-items: center
  justify-content: center
  z-index: 1
  margin-top: 12px

  .timeline-item.active &
    border-color: $alfa_friendly_succes
    background: lighten($alfa_friendly_succes, 40%)

  .timeline-item.closed &
    border-color: $alfa_friendly_background_medium
    background: $alfa_friendly_background_light

.timeline-content
  flex: 1
  margin-left: 16px
  min-width: 0

.timeline-line
  position: absolute
  left: 15px
  top: 44px
  bottom: -20px
  width: 2px
  background: $alfa_friendly_background_light

.reserve-card
  background: $alfa_friendly_background_ultra_light
  border: 1px solid $alfa_friendly_background_light
  border-radius: 12px
  padding: 16px
  transition: all 0.2s ease

  .timeline-item.active &
    border-color: $alfa_friendly_succes
    background: lighten($alfa_friendly_succes, 48%)

  .timeline-item.closed &
    opacity: 0.7

.reserve-header
  display: flex
  justify-content: space-between
  align-items: flex-start
  margin-bottom: 12px
  gap: 12px

.reserve-dates
  display: flex
  align-items: center
  gap: 8px
  font-weight: 500
  color: $alfa_friendly_background_hard
  font-size: 14px
  white-space: nowrap

.reserve-user
  display: flex
  flex-direction: column
  gap: 4px
  margin-bottom: 8px

  .user-label
    font-size: 12px
    color: $alfa_friendly_background_medium
    font-weight: 400

  .user-name
    font-size: 14px
    color: $alfa_friendly_background_hard
    font-weight: 500

.reserve-duration
  font-size: 12px
  color: $alfa_friendly_background_medium
  font-style: italic
</style>