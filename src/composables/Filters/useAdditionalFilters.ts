import { ref, watch } from 'vue';
import SeizedPropertyFiltersService from '@/Domains/Stock/API/Filters/SeizedPropertyFiltersService';
import UsersService from '@/services/Stock/api/Shared/UsersService';
import ParkingService from '@/Domains/Stock/API/Filters/SeizedPropertyParkings';
import RegistrationStatusService from '@/services/Stock/api/Shared/RegistrationStatusService';

export function useAdditionalFilters(filters, emit) {
  const isLoading = ref({
    engineTypes: false,
    wheelFormulas: false,
    transmissionTypes: false,
    driveUnits: false,
    responsibles: false,
    reserveResponsibles: false,
    groupLeaders: false,
    dealers: false,
    lessees: false,
    keysCount: false,
    fuelTypes: false,
    regions: false,
    addresses: false,
    registrationStatus: false,
  });

  const engineTypeItems = ref([]);
  const wheelFormulaItems = ref([]);
  const transmissionTypeItems = ref([]);
  const driveUnitItems = ref([]);
  const responsibleItems = ref([]);
  const reserveResponsibleItems = ref([]);
  const groupLeaderItems = ref([]);
  const dealerItems = ref([]);
  const lesseeItems = ref([]);
  const keysCountItems = ref([]);
  const fuelTypeItems = ref([]);
  const regionItems = ref([]);
  const addressItems = ref([]);
  const registrationStatusItems = ref([]);

  const engineType = ref([]);
  const wheelFormula = ref([]);
  const transmissionType = ref([]);
  const driveUnit = ref([]);
  const responsible = ref([]);
  const reserveResponsible = ref([]);
  const groupLeader = ref<string | null>(null);
  const dealer = ref([]);
  const lessee = ref([]);
  const keysCount = ref([]);
  const fuelType = ref([]);
  const region = ref([]);
  const address = ref([]);
  const registrationStatus = ref([]);
  const taxi = ref(null);

  const countActiveFilters = () => {
    let count = 0;

    if (engineType.value.length) count += engineType.value.length;
    if (wheelFormula.value.length) count += wheelFormula.value.length;
    if (transmissionType.value.length) count += transmissionType.value.length;
    if (driveUnit.value.length) count += driveUnit.value.length;
    if (responsible.value.length) count += responsible.value.length;
    if (reserveResponsible.value.length) count += reserveResponsible.value.length;
    if (dealer.value.length) count += dealer.value.length;
    if (lessee.value.length) count += lessee.value.length;
    if (keysCount.value.length) count += keysCount.value.length;
    if (fuelType.value.length) count += fuelType.value.length;
    if (region.value.length) count += region.value.length;
    if (address.value.length) count += address.value.length;
    if (registrationStatus.value.length) count += registrationStatus.value.length;
    if (taxi.value !== null && taxi.value !== undefined) count += 1;
    if (groupLeader.value !== null && groupLeader.value !== '') count += 1;
    
    return count;
  };

  const syncInputValues = () => {
    engineType.value = filters.engineType || [];
    wheelFormula.value = filters.wheelFormula || [];
    transmissionType.value = filters.transmissionType || [];
    driveUnit.value = filters.driveUnit || [];
    responsible.value = filters.responsible || [];
    reserveResponsible.value = filters.reserveResponsible || [];
    groupLeader.value = filters.groupLeader || null; 
    dealer.value = filters.dealer || [];
    lessee.value = filters.lessee || [];
    keysCount.value = filters.keysCount || [];
    fuelType.value = filters.fuelType || [];
    region.value = filters.region || [];
    address.value = filters.address || [];
    registrationStatus.value = filters.registrationStatus || [];
    taxi.value = filters.taxi || null;
  };

  const loadAddresses = async (selectedRegions = []) => {
    try {
      isLoading.value.addresses = true;
      const addressesResponse = await ParkingService.fetchParkingAddresses(selectedRegions);
      addressItems.value = addressesResponse.map(address => ({
        text: address,
        value: address,
      }));
    } catch (error) {
      console.error('Ошибка при загрузке адресов:', error);
      addressItems.value = [];
    } finally {
      isLoading.value.addresses = false;
    }
  };

  const loadRegistrationStatuses = async () => {
    try {
      isLoading.value.registrationStatus = true;
      const statusesResponse = await RegistrationStatusService.fetchRegistrationStatuses();
      registrationStatusItems.value = statusesResponse.map(status => ({
        text: status.name,
        value: status.value,
      }));
    } catch (error) {
      console.error('Ошибка при загрузке статусов регистрации:', error);
      registrationStatusItems.value = [];
    } finally {
      isLoading.value.registrationStatus = false;
    }
  };

  const loadFilterData = async () => {
    try {
      isLoading.value.engineTypes = true;
      const fuelTypesResponse = await SeizedPropertyFiltersService.fetchFuelTypes();
      fuelTypeItems.value = fuelTypesResponse.map(item => ({
        text: item.name,
        value: item.uid,
      }));
      isLoading.value.engineTypes = false;

      isLoading.value.wheelFormulas = true;
      const wheelFormulasResponse = await SeizedPropertyFiltersService.fetchWheelFormulas();
      wheelFormulaItems.value = wheelFormulasResponse.map(item => ({
        text: item.name,
        value: item.uid,
      }));
      isLoading.value.wheelFormulas = false;

      isLoading.value.transmissionTypes = true;
      const transmissionTypesResponse = await SeizedPropertyFiltersService.fetchTransmissionTypes();
      transmissionTypeItems.value = transmissionTypesResponse.map(item => ({
        text: item.name,
        value: item.uid,
      }));
      isLoading.value.transmissionTypes = false;

      isLoading.value.driveUnits = true;
      const driveUnitsResponse = await SeizedPropertyFiltersService.fetchDriveUnits();
      driveUnitItems.value = driveUnitsResponse.map(item => ({
        text: item.name,
        value: item.uid,
      }));
      isLoading.value.driveUnits = false;

      isLoading.value.responsibles = true;
      const usersResponse = await UsersService.fetchUsers();
      responsibleItems.value = usersResponse.map(user => ({
        text: user.employee_display || user.uid,
        value: user.uid,
        ...user,
      }));
      isLoading.value.responsibles = false;

      isLoading.value.reserveResponsibles = true;
      reserveResponsibleItems.value = usersResponse.map(user => ({
        text: user.employee_display || user.uid,
        value: user.uid,
        ...user,
      }));
      isLoading.value.reserveResponsibles = false;
      
      isLoading.value.groupLeaders = true;
      const groupLeadersResponse = await UsersService.fetchGroupLeaders();
      groupLeaderItems.value = groupLeadersResponse.map(leader => ({
        text: leader.employee_display,
        value: leader.uid,
      }));
      isLoading.value.groupLeaders = false;

      isLoading.value.dealers = true;
      const dealersResponse = await SeizedPropertyFiltersService.fetchParticipants('dealer'); 
      dealerItems.value = dealersResponse.map(item => ({
        text: item.name,
        value: item.uid,
      }));
      isLoading.value.dealers = false;

      isLoading.value.lessees = true;
      const lesseesResponse = await SeizedPropertyFiltersService.fetchParticipants('lessee');
      lesseeItems.value = lesseesResponse.map(item => ({
        text: item.name,
        value: item.uid,
      }));
      isLoading.value.lessees = false;

      isLoading.value.keysCount = true;
      const keysCountResponse = await SeizedPropertyFiltersService.fetchKeysCount();
      keysCountItems.value = keysCountResponse.map(item => ({
        text: item.name,
        value: item.uid,
      }));
      isLoading.value.keysCount = false;

      isLoading.value.regions = true;
      const regionsResponse = await ParkingService.fetchParkingRegions();
      regionItems.value = regionsResponse.map(region => ({
        text: region,
        value: region,
      }));
      isLoading.value.regions = false;

      await loadAddresses();
      await loadRegistrationStatuses();
    } catch (error) {
      console.error('Ошибка при загрузке данных для дополнительных фильтров:', error);
    }
  };

  watch(
      region,
      async newRegions => {
        if (newRegions && newRegions.length > 0) {
          await loadAddresses(newRegions);
          address.value = [];
          filters.address = [];
          emit('update:filter', 'address', []);
        } else {
          await loadAddresses([]);
        }
      },
      { deep: true }
  );

  const applyAdditionalFilters = () => {
  };

  const resetAdditionalFilters = () => {
    engineType.value = [];
    wheelFormula.value = [];
    transmissionType.value = [];
    driveUnit.value = [];
    responsible.value = [];
    reserveResponsible.value = [];
    groupLeader.value = null;
    dealer.value = [];
    lessee.value = [];
    keysCount.value = [];
    fuelType.value = [];
    region.value = [];
    address.value = [];
    registrationStatus.value = [];
    taxi.value = null;
  };

  return {
    isLoading,
    engineTypeItems,
    wheelFormulaItems,
    transmissionTypeItems,
    driveUnitItems,
    responsibleItems,
    reserveResponsibleItems,
    groupLeaderItems,
    dealerItems,
    lesseeItems,
    keysCountItems,
    fuelTypeItems,
    regionItems,
    addressItems,
    registrationStatusItems,
    engineType,
    wheelFormula,
    transmissionType,
    driveUnit,
    responsible,
    reserveResponsible,
    groupLeader,
    dealer,
    lessee,
    keysCount,
    fuelType,
    region,
    address,
    registrationStatus,
    taxi,
    syncInputValues,
    loadFilterData,
    loadAddresses,
    loadRegistrationStatuses,
    applyAdditionalFilters,
    resetAdditionalFilters,
    countActiveFilters,
  };
}