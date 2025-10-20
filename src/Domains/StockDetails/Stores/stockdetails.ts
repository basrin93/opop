import { defineStore } from 'pinia';
import { tabs } from '@/constants/tabs';
import InProgress from '@/components/ui/banners/InProgress.vue';
import RealizationV2 from '@/Domains/StockDetails/Components/Realization/RealizationV2.vue';
import ReservesContainer from '@/Domains/StockDetails/Components/Reserve/ReservesContainer.vue';
import { useFeatures } from '@/composables/useFeatures';

const { isEnabled } = useFeatures();

interface PropertyState {
  state: string;
  stateCode: number;
  message: string | null;
}

interface TabItem {
  id: string;
  name: string;
}

export const useLayoutStore = defineStore('layout', {
  state: () => ({
    activeTab: '',
    isLoading: false,
    isSidebarCollapsed: false,
    propertyState: null as PropertyState | null,
    isInitialized: false,
    loadedTabs: [] as TabItem[],
  }),

  getters: {
    currentComponent: state => {
      const tab = tabs.find(tab => tab.id === state.activeTab);
      if (!tab) {
        return InProgress;
      }

      if (
        tab.name?.toLowerCase().includes('резерв') ||
        tab.name?.toLowerCase().includes('reserve') ||
        tab.id === 'Reserve'
      ) {
        return ReservesContainer;
      }

      if (tab.id === 'Realization' && isEnabled('REALIZATION_V2').value) {
        return RealizationV2;
      }
      return tab.component;
    },

    breadcrumbItems: state => [
      {
        title: 'Назад',
        path: '/stock',
      },
      {
        title: state.loadedTabs.find(tab => tab.id === state.activeTab)?.name || '',
        path: '',
      },
    ],
  },

  actions: {
    toggleSidebar() {
      this.isSidebarCollapsed = !this.isSidebarCollapsed;
    },

    setLoading(value: boolean) {
      this.isLoading = value;
    },

    setActiveTab(tabId: string) {
      this.activeTab = tabId;
      try {
        sessionStorage.setItem('stockDetails_activeTab', tabId);
      } catch (error) {
        console.warn('Ошибка сохранения в sessionStorage:', error);
      }
    },

    initializeWithTabs(loadedTabs: TabItem[]) {
      this.loadedTabs = loadedTabs;

      try {
        const savedTab = sessionStorage.getItem('stockDetails_activeTab');
        if (savedTab && loadedTabs.some(tab => tab.id === savedTab)) {
          this.activeTab = savedTab;
        } else if (loadedTabs.length > 0) {
          this.activeTab = loadedTabs[0].id;
        }
      } catch (error) {
        console.warn('Ошибка загрузки из sessionStorage:', error);
        if (loadedTabs.length > 0) {
          this.activeTab = loadedTabs[0].id;
        }
      }

      this.isInitialized = true;
    },
  },
});
