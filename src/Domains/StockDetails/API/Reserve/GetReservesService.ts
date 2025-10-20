import { useAuthenticatedRequest } from '@/composables/Auth/useAuthenticatedRequest';

interface ReserveResponsible {
  reserveResponsibleUserId: string;
  reserveResponsibleUserName: string;
}

interface ClosedBy {
  uid: string;
  name: string;
}

export interface Reserve {
  uid: string;
  reserve_responsible: ReserveResponsible;
  start_date: string;
  end_date: string;
  closed_by: ClosedBy | null;
  duration: number;
}

interface ReservesResponse {
  items: Reserve[];
}

class GetReservesService {
  private authenticatedRequest;

  constructor() {
    this.authenticatedRequest = useAuthenticatedRequest({
      baseURL: window.SERVICE_ENVS.API_URL,
    });
  }

  async fetchReserves(uid: string): Promise<Reserve[]> {
    try {
      console.log('🔄 Fetching reserves for uid:', uid);

      const response = await this.authenticatedRequest.makeRequest<ReservesResponse>(
          `v1/seized-property-items/${uid}/reserves`,
          {
            method: 'GET',
          }
      );

      console.log('✅ Raw API response:', response);
      return response?.items || [];
    } catch (error) {
      console.error('❌ Ошибка в сервисе получения резервов:', error);
      throw error;
    }
  }
}

export default new GetReservesService();