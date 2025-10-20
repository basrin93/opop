<template>
  <div class="home-page">
    <div class="welcome-section">
      <h1 class="page-title">Добро пожаловать в систему учета изъятого имущества</h1>
      <p class="page-subtitle">Управление стоком, задачами и отчетностью в одном месте</p>
    </div>

    <div class="content-grid">
      <v-card class="info-card stats-card">
        <v-card-title class="card-title">
          <v-icon color="primary" class="mr-2">mdi-chart-line</v-icon>
          Краткая статистика
        </v-card-title>
        <v-card-text>
          <v-progress-linear v-if="isLoading" indeterminate color="primary"></v-progress-linear>
          <div v-else class="stats-grid">
            <div v-for="stat in displayStats" :key="stat.name" class="stat-item">
              <div class="stat-value">{{ formatNumber(stat.count) }}</div>
              <div class="stat-label">{{ stat.label }}</div>
            </div>
          </div>
        </v-card-text>
      </v-card>

      <v-card class="info-card notifications-card">
        <v-card-title class="card-title">
          <v-icon color="warning" class="mr-2">mdi-bell-alert</v-icon>
          Системные уведомления
        </v-card-title>
        <v-card-text>
          <v-list dense class="notifications-list">
            <v-list-item v-for="(notif, index) in systemNotifications" :key="index" class="notification-item">
              <v-list-item-icon>
                <v-icon :color="notif.type === 'info' ? 'info' : notif.type === 'warning' ? 'warning' : 'error'">
                  {{ notif.type === 'info' ? 'mdi-information' : notif.type === 'warning' ? 'mdi-alert' : 'mdi-alert-circle' }}
                </v-icon>
              </v-list-item-icon>
              <v-list-item-content>
                <v-list-item-title>{{ notif.title }}</v-list-item-title>
                <v-list-item-subtitle>{{ notif.date }}</v-list-item-subtitle>
              </v-list-item-content>
            </v-list-item>
          </v-list>
        </v-card-text>
      </v-card>

      <v-card class="info-card support-card">
        <v-card-title class="card-title">
          <v-icon color="warning" class="mr-2">mdi-help-circle</v-icon>
          Нужна помощь?
        </v-card-title>
        <v-card-text>
          <div class="support-content">
            <p class="support-text">
              Если у вас возникли технические проблемы, вопросы по работе системы или нужна помощь,
              создайте заявку в системе ESM.
            </p>

            <v-btn
                color="warning"
                outlined
                class="esm-btn"
                href="https://esm.alfaleasing.ru/portal/sc?category=175646516206203357"
                target="_blank"
            >
              <v-icon left>mdi-open-in-new</v-icon>
              Открыть портал ESM
            </v-btn>

            <v-divider class="my-2"></v-divider>

            <div class="support-info">
              <h4 class="mb-1">Что можно сделать в ESM:</h4>
              <ul class="support-list">
                <li>Создать заявку на техническую поддержку</li>
                <li>Сообщить об ошибке в системе</li>
                <li>Запросить новую функциональность</li>
                <li>Получить консультацию по работе</li>
              </ul>
            </div>
          </div>
        </v-card-text>
      </v-card>

      <v-card class="info-card instructions-card">
        <v-card-title class="card-title">
          <v-icon color="info" class="mr-2">mdi-book-open-variant</v-icon>
          Полезные материалы
        </v-card-title>
        <v-card-text>
          <div class="instructions-content">
            <p class="instructions-text">
              Ознакомьтесь с подробными инструкциями по работе с системой учета изъятого имущества.
            </p>

            <v-btn
                color="info"
                outlined
                class="wiki-btn"
                href="https://wiki.alfaleasing.ru/spaces/requirementsspace/pages/229382382/%D0%98%D0%BD%D1%81%D1%82%D1%80%D1%83%D0%BA%D1%86%D0%B8%D0%B8+%D0%9D%D0%A0%D0%9C+%D0%9E%D0%A0%D0%98%D0%98"
                target="_blank"
            >
              <v-icon left>mdi-open-in-new</v-icon>
              Открыть инструкции
            </v-btn>

            <v-divider class="my-2"></v-divider>

            <div class="instructions-info">
              <h4 class="mb-1">В инструкциях вы найдете:</h4>
              <ul class="instructions-list">
                <li>Руководство по работе со Стоком</li>
                <li>Управление карточками имущества</li>
                <li>Формирование отчетов</li>
                <li>Работа с резервами и оценками</li>
              </ul>
            </div>
          </div>
        </v-card-text>
      </v-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import SeizedPropertiesAggregateService from '@/Domains/Stock/API/SeizedPropertiesAggregateService';

interface TabData {
  name: string;
  label: string;
  count: number;
}

const isLoading = ref(false);
const statsData = ref<TabData[]>([]);

const systemNotifications = ref([
  {
    title: 'Обновление системы запланировано на 15.10.2025',
    date: '10.10.2025',
    type: 'info'
  },
  {
    title: 'Новая функция: массовое создание резервов',
    date: '08.10.2025',
    type: 'info'
  }
]);

const displayStats = computed(() => {
  return statsData.value.filter(stat =>
      ['Approved_for_sale', 'On_sale', 'Sold'].includes(stat.name)
  );
});

const formatNumber = (num: number): string => {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
};

const fetchStats = async () => {
  try {
    isLoading.value = true;
    const data = await SeizedPropertiesAggregateService.fetchAggregate();
    if (data.tabs?.length > 0) {
      statsData.value = data.tabs;
    }
  } catch (error) {
    console.error('Ошибка загрузки статистики:', error);
  } finally {
    isLoading.value = false;
  }
};

onMounted(() => {
  fetchStats();
});
</script>

<style scoped lang="sass">
.home-page
  padding: 12px
  max-width: 1400px
  margin: 0 auto
  height: calc(100vh - #{$header-height})
  overflow-y: auto
  display: flex
  flex-direction: column
  @include thin-scrollbar

.welcome-section
  flex-shrink: 0
  margin-bottom: 16px
  text-align: center
  background: $alfa_friendly_background_ultra_light
  padding: 24px 32px
  border-radius: 12px
  border: 2px solid $alfa_friendly_background_light
  position: relative
  overflow: hidden


.page-title
  font-size: 26px
  font-weight: 600
  color: $alfa_friendly_background_hard
  margin-bottom: 6px
  line-height: 1.2

.page-subtitle
  font-size: 14px
  color: $alfa_friendly_background_medium
  line-height: 1.4

.content-grid
  display: grid
  grid-template-columns: repeat(3, 1fr)
  gap: 16px
  flex: 1
  min-height: 0
  grid-auto-rows: min-content
  align-content: start

.info-card
  border-radius: 8px
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08)
  transition: all 0.3s ease
  display: flex
  flex-direction: column
  min-height: 0

  &:hover
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12)

.card-title
  font-weight: 600
  font-size: 16px
  padding: 14px 18px
  border-bottom: 1px solid $alfa_friendly_background_light
  flex-shrink: 0

.stats-card
  grid-column: span 3

  .v-card-text
    padding: 20px

.stats-grid
  display: grid
  grid-template-columns: repeat(3, 1fr)
  gap: 16px

.stat-item
  text-align: center
  padding: 16px
  border-radius: 8px
  background: $alfa_friendly_background_light

.stat-value
  font-size: 32px
  font-weight: 700
  color: $alfa_primary-blue
  margin-bottom: 8px
  line-height: 1

.stat-label
  font-size: 12px
  color: $alfa_friendly_background_medium
  text-transform: uppercase
  letter-spacing: 0.5px
  line-height: 1.3

.notifications-card,
.support-card,
.instructions-card
  .v-card-text
    overflow-y: auto
    min-height: 0
    flex: 1
    @include thin-scrollbar

.notifications-card
  .v-card-text
    padding: 0

.notifications-list
  background: transparent

.notification-item
  border-bottom: 1px solid $alfa_friendly_background_light
  min-height: 56px

  &:last-child
    border-bottom: none

  &:hover
    background-color: rgba(0, 0, 0, 0.02)

.support-card,
.instructions-card
  .v-card-text
    padding: 18px

.support-content,
.instructions-content
  padding: 0

.support-text,
.instructions-text
  font-size: 13px
  line-height: 1.5
  margin-bottom: 12px
  color: $alfa_friendly_background_hard

.esm-btn,
.wiki-btn
  width: 100%
  height: 40px !important
  text-transform: none
  font-size: 14px
  font-weight: 500

.support-info,
.instructions-info
  h4
    font-size: 13px
    font-weight: 600
    color: $alfa_friendly_background_hard
    margin-bottom: 2px

  .support-list,
  .instructions-list
    list-style: none
    padding-left: 0
    margin: 6px 0

    li
      padding: 4px 0
      padding-left: 20px
      position: relative
      font-size: 13px
      color: $alfa_friendly_background_hard
      line-height: 1.4

      &:before
        content: '•'
        position: absolute
        left: 8px
        color: $alfa_primary-blue
        font-weight: bold
        font-size: 14px

@media (max-width: 1200px)
  .content-grid
    grid-template-columns: repeat(2, 1fr)

  .stats-card
    grid-column: span 2

  .stats-grid
    grid-template-columns: repeat(2, 1fr)

@media (max-width: 768px)
  .content-grid
    grid-template-columns: 1fr

  .stats-card
    grid-column: span 1

  .stats-grid
    grid-template-columns: 1fr
</style>