import { defineStore } from 'pinia';
import type { ComputedRef, Ref } from 'vue';
import { computed, ref } from 'vue';
import EditableFieldsService from '@/Domains/Stock/API/EditableFieldsService';
import SeizedPropertyStatusService from '@/Domains/StockDetails/API/Status/SeizedPropertyStatusService';
import UsersService from '@/services/Stock/api/Shared/UsersService';
import RegistrationStatusService, { RegistrationStatusOption } from '@/services/Stock/api/Shared/RegistrationStatusService';
import type {
  EditableField,
  FormState,
  KeysCountOption,
  MassEditStore,
  RestrictionOption,
  SelectedStatus,
  StatusOption,
  UserOption,
} from '../Types/massEdit';
import { SeizedPropertyStatuses } from '@/Domains/StockDetails/Enums/SeizedPropertyStatus';
import { StatusGroup } from '@/stores/Shared/statusGroup';
import { mapRestrictionsValue } from '@/Domains/Stock/Utils/mapRestrictionsValue';
import { mapKeysCountValue } from '@/Domains/Stock/Utils/mapKeysCountValue';
import { cleanNumericValue } from '@/Domains/Stock/Utils/cleanNumericValue';

export const useMassEditStore = defineStore('massEdit', (): MassEditStore => {
  // Состояние
  const isLoading: Ref<boolean> = ref(false);
  const isStatusLoading: Ref<boolean> = ref(false);
  const isUsersLoading: Ref<boolean> = ref(false);
  const isKeysCountLoading: Ref<boolean> = ref(false);
  const isRegistrationStatusLoading: Ref<boolean> = ref(false);

  const fields: Ref<EditableField[]> = ref([]);
  const statusOptions: Ref<StatusOption[]> = ref([]);
  const userOptions: Ref<UserOption[]> = ref([]);
  const keysCountOptions: Ref<KeysCountOption[]> = ref([]);

  const selectedItemsCount: Ref<number> = ref(0);
  const showMultiSelectWarning: Ref<boolean> = ref(false);

  const restrictionOptions: Ref<RestrictionOption[]> = ref([
    { text: 'Да', value: true },
    { text: 'Нет', value: false },
  ]);

  const registrationStatusOptions: Ref<RegistrationStatusOption[]> = ref([]);

  const formState: Ref<FormState> = ref({
    status: null,
    responsible_user: null,
    keys_count: null,
    owners_count: null,
    restrictions: null,
    registration_status: null,
    mileage: null,
    engine_hours: null,
    realization_cost: null,
    Avito: null,
    Drom: null,
    Alfaleasing: null,
  });

  const selectedFieldCodes: Ref<string[]> = ref([]);

  // Фильтрация полей рекламы по feature flag
  function filterAdvertisementFields(fieldsArray: EditableField[]): EditableField[] {
    if (window.SERVICE_ENVS?.FEATURES?.ADVERTISEMENT === true) {
      return fieldsArray;
    }

    const advertisementCodes: string[] = ['Avito', 'Drom', 'Alfaleasing'];
    return fieldsArray.filter(field => !advertisementCodes.includes(field.code));
  }

  // Функция для проверки доступности поля для массового редактирования
  const isFieldAvailableForMassEdit: ComputedRef<(fieldCode: string) => boolean> = computed(() => {
    return (fieldCode: string): boolean => {
      if (selectedItemsCount.value <= 1) return true;

      const field = fields.value.find(f => f.code === fieldCode);
      return field ? field.massChange : true;
    };
  });

  // Функция получения списка полей с проверкой доступности
  const availableFields: ComputedRef<EditableField[]> = computed(() => {
    return fields.value.map(field => ({
      ...field,
      disabled: selectedItemsCount.value > 1 && !field.massChange,
    }));
  });

  // Действия
  async function loadFields(): Promise<void> {
    isLoading.value = true;
    try {
      const response = await EditableFieldsService.fetchEditableFields('active');
      if (response && response.rows) {
        fields.value = filterAdvertisementFields(response.rows);
      }
    } catch (error) {
      console.error('Ошибка загрузки полей:', error);
      fields.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  function setSelectedItemsCount(count: number): void {
    selectedItemsCount.value = count;

    if (count > 1) {
      const hasNonMassFields = selectedFieldCodes.value.some(code => {
        const field = fields.value.find(f => f.code === code);
        return field && !field.massChange;
      });

      showMultiSelectWarning.value = hasNonMassFields;

      if (hasNonMassFields) {
        selectedFieldCodes.value = selectedFieldCodes.value.filter(code => {
          const field = fields.value.find(f => f.code === code);
          return field && field.massChange;
        });
      }
    } else {
      showMultiSelectWarning.value = false;
    }
  }

  function handleFieldsChange(selectedCodes: string[]): void {
    if (selectedItemsCount.value > 1) {
      selectedFieldCodes.value = selectedCodes.filter(code => {
        const field = fields.value.find(f => f.code === code);
        return field && field.massChange;
      });
    } else {
      selectedFieldCodes.value = selectedCodes;
    }
  }

  async function loadStatusOptions(selectedStatuses: SelectedStatus[] = []): Promise<void> {
    if (isStatusLoading.value) return;
    isStatusLoading.value = true;

    try {
      if (!selectedStatuses.length) {
        statusOptions.value = [];
        return;
      }

      const filteredStatuses = selectedStatuses.filter(item => Boolean(item.statusCode) && item.statusCode !== 'Reserved');

      if (filteredStatuses.length === 0) {
        statusOptions.value = [];
        return;
      }

      const statusCodes = filteredStatuses.map(item => item.statusCode);
      const uniqueStatusCodes = Array.from(new Set(statusCodes));

      if (uniqueStatusCodes.length === 0) {
        statusOptions.value = [
          SeizedPropertyStatuses.TerminatedNotSeized,
          SeizedPropertyStatuses.TerminatedSeized,
          SeizedPropertyStatuses.TerminatedImpossibleSeized,
          SeizedPropertyStatuses.TerminatedSelling,
          SeizedPropertyStatuses.Returned,
        ];
        return;
      }

      const allStatusesPromises: Promise<StatusOption[]>[] = uniqueStatusCodes.map(statusCode => {
        return SeizedPropertyStatusService.authenticatedRequest.makeRequest<StatusOption[]>(
            'v1/seized-property-items/statuses',
            {
              method: 'GET',
              params: {
                status_group: StatusGroup.Active,
                current_status: statusCode,
                mass_operation: 'true',
              },
            }
        );
      });

      if (allStatusesPromises.length === 0) {
        statusOptions.value = [];
        return;
      }

      const results = await Promise.all(allStatusesPromises);
      const statusCounts = new Map<string, number>();
      const allStatuses: StatusOption[] = [];

      results.forEach(statuses => {
        if (Array.isArray(statuses)) {
          statuses.forEach(status => {
            allStatuses.push(status);
            statusCounts.set(status.code, (statusCounts.get(status.code) || 0) + 1);
          });
        }
      });

      const mergedStatuses: StatusOption[] = [];
      const addedCodes = new Set<string>();

      allStatuses.forEach(status => {
        if (!addedCodes.has(status.code) && status.code !== 'Reserved') {
          addedCodes.add(status.code);
          const isAvailableForAll = statusCounts.get(status.code) === uniqueStatusCodes.length;
          mergedStatuses.push({
            ...status,
            isAvailableForAll,
          });
        }
      });

      statusOptions.value = mergedStatuses;
    } catch (error) {
      statusOptions.value = [];
    } finally {
      isStatusLoading.value = false;
    }
  }

  async function loadUsers(): Promise<void> {
    if (isUsersLoading.value) return;

    isUsersLoading.value = true;
    try {
      const users = await UsersService.fetchUsers();

      userOptions.value = users.map(user => ({
        uid: user.uid,
        name: user.employee_display || 'Без имени',
        city: null,
        timezone: null,
        isBlocked: !user.is_active,
        activityExternal: false,
      }));
    } catch (error) {
      console.error('Ошибка загрузки пользователей:', error);
      userOptions.value = [];
    } finally {
      isUsersLoading.value = false;
    }
  }

  async function loadKeysCount(): Promise<void> {
    if (isKeysCountLoading.value) return;

    isKeysCountLoading.value = true;
    try {
      const keyMapping = [
        { name: 'Не применимо', value: 'NONE' },
        { name: '1 ключ', value: 'ONE' },
        { name: '2 ключа', value: 'TWO' },
      ];

      keysCountOptions.value = keyMapping.map(item => ({
        text: item.name,
        value: item.value,
      }));
    } catch (error) {
      console.error('Ошибка загрузки списка количества ключей:', error);
      keysCountOptions.value = [
        { text: 'Не применимо', value: 'NONE' },
        { text: '1 ключ', value: 'ONE' },
        { text: '2 ключа', value: 'TWO' },
      ];
    } finally {
      isKeysCountLoading.value = false;
    }
  }

  async function loadRegistrationStatuses(): Promise<void> {
    if (isRegistrationStatusLoading.value) return;

    isRegistrationStatusLoading.value = true;
    try {
      registrationStatusOptions.value = await RegistrationStatusService.fetchRegistrationStatuses();
    } catch (error) {
      console.error('Ошибка загрузки статусов регистрации:', error);
      registrationStatusOptions.value = [];
    } finally {
      isRegistrationStatusLoading.value = false;
    }
  }

  function resetForm(): void {
    selectedFieldCodes.value = [];
    formState.value = {
      status: null,
      responsible_user: null,
      keys_count: null,
      owners_count: null,
      restrictions: null,
      registration_status: null,
      mileage: null,
      engine_hours: null,
      realization_cost: null,
      Avito: null,
      Drom: null,
      Alfaleasing: null,
    };
    statusOptions.value = [];
    userOptions.value = [];
    keysCountOptions.value = [];
    registrationStatusOptions.value = [];
    showMultiSelectWarning.value = false;
  }

  // Функция для предзаполнения формы значениями из одной выбранной строки
  function prefillFormFromSingleItem(item: any): void {
    if (!item) return;

    const mappedKeysCount = mapKeysCountValue(item.keys_count);

    formState.value = {
      status: null,
      responsible_user: item.responsible || null,
      keys_count: mappedKeysCount,
      owners_count: cleanNumericValue(item.owners_count),
      restrictions: mapRestrictionsValue(item.restrictions ?? null),
      registration_status: item.registration_status || null,
      mileage: cleanNumericValue(item.mileage),
      engine_hours: cleanNumericValue(item.engine_hours),
      realization_cost: cleanNumericValue(item.realization_cost),
      Avito: item.classifiedsAds?.avito?.link || null,
      Drom: item.classifiedsAds?.drom?.link || null,
      Alfaleasing: item.classifiedsAds?.alfa?.link || null,
    };
  }

  return {
    // Состояние
    isLoading,
    isStatusLoading,
    isUsersLoading,
    isKeysCountLoading,
    isRegistrationStatusLoading,
    fields,
    statusOptions,
    userOptions,
    keysCountOptions,
    restrictionOptions,
    registrationStatusOptions,
    formState,
    selectedFieldCodes,
    selectedItemsCount,
    showMultiSelectWarning,
    isFieldAvailableForMassEdit,
    availableFields,

    // Методы
    loadFields,
    loadStatusOptions,
    loadUsers,
    loadKeysCount,
    loadRegistrationStatuses,
    resetForm,
    prefillFormFromSingleItem,
    setSelectedItemsCount,
    handleFieldsChange,
  };
});