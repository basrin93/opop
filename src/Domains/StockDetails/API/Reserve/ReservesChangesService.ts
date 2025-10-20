import { useAuthenticatedRequest } from '@/composables/Auth/useAuthenticatedRequest';

interface CreateReserveRequest {
  responsible_user_uid: string;
  seized_property_uids: string[];
}
interface ReserveReportItem {
  vin: string;
  message: string;
}

export interface ReserveOperationResponse {
  all: number;
  successed: number;
  failed: number;
  report: ReserveReportItem[];
}

class ReserveService {
  private authenticatedRequest;

  constructor() {
    this.authenticatedRequest = useAuthenticatedRequest({
      baseURL: window.SERVICE_ENVS.API_URL,
    });
  }

  async createReserve(
      reserveResponsibleUserUid: string,
      seizedPropertyUids: string[]
  ): Promise<ReserveOperationResponse> {
    const requestBody: CreateReserveRequest = {
      responsible_user_uid: reserveResponsibleUserUid,
      seized_property_uids: seizedPropertyUids,
    };

    try {
      const response = await this.authenticatedRequest.makeRequest<ReserveOperationResponse>(
          'v1/reserves',
          {
            method: 'POST',
            body: requestBody,
          }
      );

      return response || { all: 0, successed: 0, failed: 0, report: [] };
    } catch (error) {
      console.error('❌ Ошибка в сервисе создания резерва:', error);
      throw error;
    }
  }
}

export default new ReserveService();