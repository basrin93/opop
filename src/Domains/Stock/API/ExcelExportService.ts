import { useAuthenticatedRequest } from '@/composables/Auth/useAuthenticatedRequest';

class ExcelExportService {
  private authenticatedRequest;

  constructor() {
    this.authenticatedRequest = useAuthenticatedRequest({
      baseURL: window.SERVICE_ENVS.API_URL,
    });
  }

  async exportToExcel(
      filters: any,
      page: number = 1,
      perPage: number = 100,
      statusGroup: string = 'Active',
      sortColumns: string[] = [],
      sortDirections: boolean[] = []
  ): Promise<{ data: Blob; headers: Headers }> {
    try {
      const requestBody = {
        filter: filters,
        page,
        per_page: perPage,
        sort_column: sortColumns.length > 0 ? sortColumns : undefined,
        sort_desc: sortDirections.length > 0 ? sortDirections : undefined,
      };

      console.log('📊 Excel Export запрос с сортировкой:', {
        sort_column: sortColumns,
        sort_desc: sortDirections,
      });

      const response = await this.authenticatedRequest.makeRequest<Blob>(
          'v1/seized-property-items/xlsx',
          {
            method: 'POST',
            body: requestBody,
            responseType: 'blob',
            includeHeaders: true,
            headers: {
              Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/zip',
            },
            params: {
              status_group: statusGroup,
            },
          }
      );

      if (!response) {
        throw new Error('Не удалось получить данные');
      }

      return response as { data: Blob; headers: Headers };
    } catch (error) {
      console.error('Ошибка при экспорте в Excel:', error);
      throw error;
    }
  }

  private decodeBase64Message(base64String: string): string {
    try {
      return decodeURIComponent(escape(atob(base64String)));
    } catch (e) {
      console.warn('Не удалось декодировать сообщение:', e);
      return base64String;
    }
  }

  downloadFile(response: { data: Blob; headers: Headers }): void {
    const { data: blob, headers } = response;
    const contentType = headers.get('content-type');
    const xMessage = headers.get('x-message');
    const contentDisposition = headers.get('content-disposition');

    if (xMessage) {
      const decodedMessage = this.decodeBase64Message(xMessage);
      console.log('📨 Сообщение от сервера:', decodedMessage);
    }

    let filename = this.generateDefaultFilename(contentType);

    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename\*=UTF-8''(.+?)(?:;|$)/);
      if (filenameMatch) {
        try {
          filename = decodeURIComponent(filenameMatch[1]);
        } catch (e) {
          console.warn('Не удалось декодировать имя файла из заголовка');
        }
      }
    }

    console.log('📥 Скачивание файла:', filename);
    this.triggerDownload(blob, filename);
  }

  private generateDefaultFilename(contentType: string | null): string {
    const now = new Date();
    const dateStr = now
        .toLocaleDateString('ru-RU', {
          day: '2-digit',
          month: '2-digit',
          year: '2-digit',
        })
        .replace(/\./g, '_');

    const timeStr = now
        .toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        })
        .replace(':', '_');

    const extension = contentType?.includes('application/zip') ? 'zip' : 'xlsx';
    return `Выгрузка стока РМ ОРИИ_${dateStr}_${timeStr}.${extension}`;
  }

  private triggerDownload(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);

    try {
      document.body.appendChild(link);
      link.click();
    } finally {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }
  }
}

export default new ExcelExportService();