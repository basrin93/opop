<template>
  <div
      class="timeline-item"
      :class="{ 'is-unread': !item.read }"
      :data-item-id="item.uid"
      @click="handleClick"
  >
    <FeedDateMarker v-if="shouldShowDateMarker(item, index)" :date="item.created_at" />

    <div class="timeline-container">
      <div class="timeline-marker">
        <div
            class="timeline-dot"
            :class="{ 'is-unread': !item.read }"
            :style="{ backgroundColor: store.getEventTypeStyle(item.event_type).color }"
        >
          <v-icon color="white" size="16">
            {{ store.getEventTypeStyle(item.event_type).icon }}
          </v-icon>
        </div>
        <div class="timeline-line"></div>
      </div>

      <v-card class="timeline-card" elevation="0">
        <div class="timeline-header">
          <v-chip
              :color="store.getEventTypeStyle(item.event_type).color"
              size="small"
              variant="flat"
              class="event-badge"
          >
            <v-icon size="13" class="badge-icon">
              {{ store.getEventTypeStyle(item.event_type).icon }}
            </v-icon>
            {{ store.getEventTypeLabel(item.event_type) }}
          </v-chip>

          <div class="header-meta">
            <span class="timeline-time">
              <v-icon size="12">mdi-clock-outline</v-icon>
              {{ formatters.formatDateTime(item.created_at) }}
            </span>
            <div class="read-indicator" :class="{ 'is-read': item.read }">
              <v-icon size="14">
                {{ item.read ? 'mdi-check-all' : 'mdi-check' }}
              </v-icon>
            </div>
          </div>
        </div>

        <h3 class="timeline-title">{{ item.title }}</h3>

        <div
            class="timeline-description"
            :class="{ 'has-link': hasPropertyData, 'is-loading': isNavigating }"
            @click.stop="handleDescriptionClick"
        >
          <v-icon v-if="hasPropertyData && !isNavigating" size="15" color="primary" class="link-icon">
            mdi-open-in-new
          </v-icon>
          <v-progress-circular
              v-if="isNavigating"
              size="13"
              width="2"
              indeterminate
              color="primary"
              class="link-icon"
          />
          <span>{{ item.description }}</span>
        </div>

        <div v-if="eventPayload" class="timeline-payload">
          <div
              v-for="(value, key) in eventPayload"
              :key="key"
              class="payload-chip"
          >
            <span class="chip-label">{{ formatters.formatPayloadKey(key) }}</span>
            <span class="chip-value">{{ formatters.formatPayloadValue(value) }}</span>
          </div>
        </div>
      </v-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, ref, watch } from 'vue';
import { isSameDay } from 'date-fns';
import FeedDateMarker from './FeedDateMarker.vue';
import { useTableRowClick } from '@/composables/useTableRowClick';

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
  index: {
    type: Number,
    required: true,
  },
});

const store = inject('feedStore');
const formatters = inject('formatters');
const { navigateToProperty } = useTableRowClick();

const isRead = computed(() => props.item && props.item.read);
const isNavigating = ref(false);

const eventPayload = computed(() => {
  if (!props.item || !props.item.payload) return null;
  try {
    const payload =
        typeof props.item.payload === 'string' ? JSON.parse(props.item.payload) : props.item.payload;
    return payload;
  } catch (e) {
    return null;
  }
});

const hasPropertyData = computed(() => props.item?.entity_uid);

function shouldShowDateMarker(item, index) {
  if (index === 0) return true;
  const currentDate = new Date(item.created_at);
  const prevDate = new Date(store.feedItems[index - 1].created_at);
  return !isSameDay(currentDate, prevDate);
}

function handleClick() {
  if (props.item && !props.item.read) {
    store.markAsRead(props.item.uid);
  }
}

async function handleDescriptionClick(event) {
  if (!hasPropertyData.value || isNavigating.value) return;

  const selection = window.getSelection();
  if (selection?.toString().trim()) {
    event.stopPropagation();
    return;
  }

  await navigateToProperty(props.item.entity_uid, event, loading => {
    isNavigating.value = loading;
  });
}

watch(
    () => isRead.value,
    newValue => {
      if (newValue) {
        nextTick(() => {
          const element = document.querySelector(`[data-item-id="${props.item.uid}"]`);
          if (element) {
            element.classList.remove('is-unread');
          }
        });
      }
    },
    { immediate: true }
);
</script>

<style lang="sass" scoped>
.timeline-item
  position: relative
  animation: fadeInUp 0.3s ease

  &.is-unread
    .timeline-dot
      box-shadow: 0 0 0 4px rgba(25, 118, 210, 0.15)
      animation: pulse 2s ease-in-out infinite

    .timeline-card
      background: linear-gradient(135deg, rgba(25, 118, 210, 0.02) 0%, rgba(255, 255, 255, 1) 100%)
      border-left: 3px solid $alfa_primary-blue

.timeline-container
  display: flex
  gap: 20px
  position: relative

.timeline-marker
  display: flex
  flex-direction: column
  align-items: center
  flex-shrink: 0
  width: 36px

.timeline-dot
  width: 36px
  height: 36px
  border-radius: 50%
  display: flex
  align-items: center
  justify-content: center
  z-index: 1
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1)
  flex-shrink: 0
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15)

.timeline-line
  width: 2px
  flex: 1
  background: linear-gradient(to bottom, rgba(0, 0, 0, 0.1), transparent)
  margin-top: 8px

.timeline-card
  flex: 1
  min-width: 0
  padding: 20px 24px
  margin-bottom: 20px
  border-radius: 12px
  border: 1px solid rgba(0, 0, 0, 0.08)
  background: white
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1)
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06)

  &:hover
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12) !important
    transform: translateX(6px)
    border-color: rgba(0, 0, 0, 0.12)

.timeline-header
  display: flex
  align-items: center
  justify-content: space-between
  gap: 16px
  margin-bottom: 14px

.event-badge
  font-size: 10px
  font-weight: 700
  text-transform: uppercase
  letter-spacing: 0.6px
  height: 28px
  padding: 0 12px
  flex-shrink: 0
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18)
  transition: all 0.2s

  .badge-icon
    margin-right: 6px

.header-meta
  display: flex
  align-items: center
  gap: 12px
  margin-left: auto

.timeline-time
  font-size: 11px
  color: rgba(0, 0, 0, 0.45)
  display: flex
  align-items: center
  gap: 4px
  white-space: nowrap
  font-weight: 500

.read-indicator
  width: 24px
  height: 24px
  border-radius: 50%
  display: flex
  align-items: center
  justify-content: center
  background: rgba(0, 0, 0, 0.04)
  color: rgba(0, 0, 0, 0.3)
  transition: all 0.2s

  &.is-read
    background: rgba(76, 175, 80, 0.1)
    color: $alfa_friendly_succes

.timeline-title
  font-size: 17px
  font-weight: 700
  color: $alfa_friendly_background_hard
  line-height: 1.4
  letter-spacing: -0.02em
  margin: 0 0 12px 0
  overflow: hidden
  text-overflow: ellipsis
  display: -webkit-box
  -webkit-line-clamp: 2
  -webkit-box-orient: vertical

.timeline-description
  font-size: 14px
  line-height: 1.6
  color: rgba(0, 0, 0, 0.75)
  padding: 14px 16px
  background: rgba(0, 0, 0, 0.02)
  border-radius: 8px
  border: 1px solid transparent
  display: flex
  align-items: flex-start
  gap: 8px
  transition: all 0.2s

  span
    flex: 1

  &.has-link
    color: $alfa_primary-blue
    cursor: pointer
    border-color: rgba(25, 118, 210, 0.15)
    background: rgba(25, 118, 210, 0.03)

  &.is-loading
    opacity: 0.6
    cursor: wait

  .link-icon
    flex-shrink: 0
    margin-top: 2px
    transition: transform 0.2s

.timeline-payload
  display: grid
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr))
  gap: 12px
  margin-top: 16px
  padding-top: 16px
  border-top: 1px solid rgba(0, 0, 0, 0.05)

.payload-chip
  display: flex
  flex-direction: column
  gap: 6px
  background: $alfa_friendly_background_light
  border-radius: 8px
  padding: 12px 16px
  border: 1px solid rgba(0, 0, 0, 0.05)
  transition: all 0.2s

.chip-label
  font-weight: 700
  color: rgba(0, 0, 0, 0.5)
  font-size: 10px
  text-transform: uppercase
  letter-spacing: 0.5px

.chip-value
  font-weight: 700
  color: $alfa_friendly_background_hard
  font-size: 15px
  letter-spacing: -0.01em
  overflow: hidden
  text-overflow: ellipsis
  white-space: nowrap

</style>