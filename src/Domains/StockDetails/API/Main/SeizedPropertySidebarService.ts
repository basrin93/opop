import { type Component } from 'vue';
import { useAuthenticatedRequest } from '@/composables/Auth/useAuthenticatedRequest';
import GeneralCharacteristics from '@/Domains/StockDetails/Components/TabsContent/GeneralCharacteristics.vue';
import DocumentsViewer from '@/Domains/StockDetails/Components/Documents/DocumentsViewer.vue';
import ValuationHistory from '@/Domains/StockDetails/Components/Valuation/ValuationHistory.vue';
import Photo from '@/Domains/StockDetails/Components/Photo/Photo.vue';
import RealizationV2 from '@/Domains/StockDetails/Components/Realization/RealizationV2.vue';
import CommentTab from '@/Domains/StockDetails/Components/Comment/CommentTab.vue';
import Advertisement from '@/Domains/StockDetails/Components/Advertisement/Advertisement.vue';

interface SidebarTab {
  id: string;
  name: string;
}

interface SidebarTabsResponse {
  tabs: SidebarTab[];
}

export interface Tab {
  id: number;
  name: string;
  icon: string;
  component: Component;
}

const getTabProperties = (name: string): { icon: string; component: Component } => {
  const loweredName = name.toLowerCase();

  if (loweredName.includes('характеристик')) {
    return {
      icon: 'mdi-car-info',
      component: GeneralCharacteristics,
    };
  }
  if (loweredName.includes('документ')) {
    return {
      icon: 'mdi-file-document',
      component: DocumentsViewer,
    };
  }
  if (loweredName.includes('оценка')) {
    return {
      icon: 'mdi-calculator',
      component: ValuationHistory,
    };
  }
  if (loweredName.includes('фото')) {
    return {
      icon: 'mdi-image-multiple',
      component: Photo,
    };
  }
  if (loweredName.includes('резерв')) {
    return {
      icon: 'mdi-bookmark',
      component: CommentTab,
    };
  }
  if (loweredName.includes('объявлени')) {
    return {
      icon: 'mdi-bullhorn',
      component: Advertisement,
    };
  }
  if (loweredName.includes('реализация')) {
    return {
      icon: 'mdi-cash-register',
      component: RealizationV2,
    };
  }

  return {
    icon: 'mdi-tab',
    component: GeneralCharacteristics,
  };
};

class SeizedPropertySidebarService {
  private authenticatedRequest;

  constructor() {
    this.authenticatedRequest = useAuthenticatedRequest({
      baseURL: window.SERVICE_ENVS.API_URL,
    });
  }

  private mapTabData(tab: SidebarTab, index: number): Tab {
    const { icon, component } = getTabProperties(tab.name);
    return {
      id: index,
      name: tab.name,
      icon,
      component,
    };
  }

  async fetchSidebarTabs(): Promise<Tab[]> {
    try {
      const response = await this.authenticatedRequest.makeRequest<SidebarTabsResponse>(
          'v1/seized-property-items/sidebar-tabs',
          {
            method: 'GET',
          }
      );

      if (!response) {
        return [];
      }

      return response.tabs.map((tab, index) => this.mapTabData(tab, index));
    } catch (error) {
      console.error('❌ Ошибка в сервисе получения вкладок:', error);
      throw error;
    }
  }
}

export default new SeizedPropertySidebarService();