<template>
  <div class="relative">
    <EditModePanel
        v-if="isEditMode"
        :all-items="Array.from(selectedItemsMap.values())"
        :selected-item-uids="selectedItemUids"
        @save="handleSave"
        @cancel="cancelEditing"
    />

    <div class="d-flex justify-space-between">
      <TableColumnNavigation :headers="headers" class="mb-4" />
      <div class="d-flex justify-space-between mb-4">
        <FilterSwitchActive />
        <MyStockToggle />
      </div>
    </div>

    <div class="table-wrapper" :class="{ 'edit-mode': isEditMode }" ref="tableWrapper">
      <EmptySearchBanner
          v-if="showEmptySearch"
          :search-query="props.search"
          @reset-search="$emit('reset-search')"
      />

      <EmptyFilterBanner v-if="showEmptyFilterBanner" @reset-filters="$emit('reset-filters')" />

      <v-data-table
          ref="dataTable"
          :headers="visibleHeadersWithIndex"
          :items="currentVisibleItems"
          :page="page"
          :items-per-page="itemsPerPage"
          :loading="false"
          class="elevation-1 scrollable-table improved-table"
          :class="{ 'table-edit-mode': isEditMode, 'skeleton-loading': shouldShowSkeleton }"
          item-key="uid"
          :footer-props="customFooterProps"
          @click:row="handleRowClick"
          @update:page="page = $event"
          @update:items-per-page="itemsPerPage = $event"
          hover
          show-select
          :value="selectedVisibleItems"
          @item-selected="handleItemSelect"
          @toggle-select-all="handleSelectAllToggle"
          hide-default-footer
      >
        <template #body.prepend v-if="!shouldShowSkeleton && virtualSpacerTop > 0">
          <tr :style="{ height: virtualSpacerTop + 'px' }">
            <td :colspan="visibleHeadersWithIndex.length"></td>
          </tr>
        </template>

        <template #item.index="{ item }">
          <TableColumnRenderer
              :item="item"
              field-path="index"
              :index="(item._virtualIndex ?? 0) + 1"
              :search="props.search"
          />
        </template>

        <template v-for="header in visibleHeaders" #[`item.${header.value}`]="{ item }">
          <TableColumnRenderer :item="item" :field-path="header.value" :search="props.search" />
        </template>

        <template #body.append v-if="!shouldShowSkeleton && virtualSpacerBottom > 0">
          <tr :style="{ height: virtualSpacerBottom + 'px' }">
            <td :colspan="visibleHeadersWithIndex.length + 1"></td>
          </tr>
        </template>
      </v-data-table>

      <div class="custom-footer">
        <v-data-footer
            :options="{
              page: page,
              itemsPerPage: itemsPerPage,
              pageStart: (page - 1) * itemsPerPage,
              pageStop: Math.min(page * itemsPerPage, props.totalCount),
              pageCount: pageCount,
              itemsLength: props.totalCount
            }"
            :pagination="{
              page: page,
              itemsPerPage: itemsPerPage,
              pageStart: (page - 1) * itemsPerPage,
              pageStop: Math.min(page * itemsPerPage, props.totalCount),
              pageCount: pageCount,
              itemsLength: props.totalCount
            }"
            :items-per-page-options="props.footerProps.itemsPerPageOptions"
            :items-per-page-text="props.footerProps.itemsPerPageText"
            @update:options="handleFooterUpdate"
        />
      </div>
    </div>

    <div class="text-center pt-2 d-flex align-center justify-center">
      <v-pagination
          v-model="page"
          :length="pageCount"
          :total-visible="7"
          :disabled="shouldShowSkeleton"
      />
    </div>

    <FloatingCopyButton
        :table-selector="'.improved-table'"
        :get-header-text="getHeaderTextByIndex"
        @copy="handleCopy"
    />

    <v-snackbar v-model="showSnackbar" :timeout="2000" color="success" location="top">
      {{ snackbarText }}
    </v-snackbar>

    <TableSorting
        ref="tableSortingRef"
        :headers="headers"
        :sort-by="sortBy"
        :sort-desc="sortDesc"
        :is-edit-mode="isEditMode"
        :should-show-skeleton="shouldShowSkeleton"
        @update:sort="sort => $emit('update:sort', sort)"
    />

    <SkeletonStyles />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue';
import { FooterProps, Header, Item } from '@/types';
import { useStockStore } from '@/Domains/Stock/Stores/stockStore';

import TableColumnRenderer from './components/CustomTableColumn.vue';
import SkeletonStyles from '@/components/ui/skeletons/SkeletonStyles.vue';
import EditModePanel from '@/Domains/Stock/Components/DataTable/MassEditComponents/Main/EditModePanel.vue';
import EmptySearchBanner from '@/Domains/Stock/Components/DataTable/components/banners/EmptySearchBanner.vue';
import EmptyFilterBanner from './components/banners/EmptyFilterBanner.vue';
import FloatingCopyButton from '@/Domains/Stock/Components/DataTable/components/FloatingCopyButton.vue';
import TableSorting from '@/Domains/Stock/Components/DataTable/components/TableSorting.vue';
import TableColumnNavigation from '@/Domains/Stock/Components/DataTable/components/TableColumnNavigation.vue';
import FilterSwitchActive from '@/Domains/Stock/Components/DataTable/modals/filters/FilterSwitchActive.vue';
import MyStockToggle from './components/MyStockToggle.vue';

import { useCopyToClipboard } from '@/Domains/Stock/Composables/table/useCopyToClipboard';
import { useTableRowClick } from '@/composables/useTableRowClick';
import { useProgressiveSkeleton } from '@/components/ui/skeletons/useProgressiveSkeleton';
import { useVirtualScroll } from '../../Composables/table/useVirtualScroll';

interface DataTableProps {
  headers: Header[];
  items: Item[];
  footerProps: FooterProps;
  search: string;
  totalCount: number;
  loading: boolean;
  sortBy: string[];
  sortDesc: boolean[];
  isEditMode?: boolean;
  searchLoading?: boolean;
  activeFiltersCount?: number;
}
const props = withDefaults(defineProps<DataTableProps>(), {
  isEditMode: false,
  searchLoading: false,
  activeFiltersCount: 0,
});

const emit = defineEmits([
  'update:sort',
  'save',
  'cancel',
  'reset-search',
  'reset-filters',
]);

const stockStore = useStockStore();
const dataTable = ref(null);
const tableSortingRef = ref(null);
const tableWrapper = ref(null);

const ROW_HEIGHT = 53;

const selectedItemUids = ref(new Set<string>());
const selectedItemsMap = ref(new Map<string, Item>());

const page = computed({
  get: () => stockStore.page,
  set: (newPage) => stockStore.handlePageChange(newPage),
});

const itemsPerPage = computed({
  get: () => stockStore.itemsPerPage,
  set: (newValue) => stockStore.handleItemsPerPageChange(newValue),
});

const pageCount = computed(() => stockStore.maxPage);

const shouldShowSkeleton = computed(() => props.loading || props.searchLoading);
const showEmptySearch = computed(
    () => props.search?.trim() && props.items.length === 0 && !shouldShowSkeleton.value
);
const showEmptyFilterBanner = computed(
    () =>
        !props.search?.trim() &&
        props.activeFiltersCount > 0 &&
        props.items.length === 0 &&
        !shouldShowSkeleton.value
);
const visibleHeaders = computed(() => props.headers?.filter(header => header.visible) || []);
const visibleHeadersWithIndex = computed(() => tableSortingRef.value?.visibleHeadersWithIndex || []);

const { displayItems } = useProgressiveSkeleton(
    computed(() => props.items),
    itemsPerPage,
    shouldShowSkeleton,
    computed(() => props.headers)
);

const { visibleItems, spacerTop, spacerBottom } = useVirtualScroll({
  items: displayItems,
  itemHeight: ROW_HEIGHT,
  bufferSize: 10,
  containerRef: tableWrapper,
});

const currentVisibleItems = computed(() => {
  if (shouldShowSkeleton.value) {
    return displayItems.value;
  }
  return visibleItems.value;
});

const virtualSpacerTop = computed(() => shouldShowSkeleton.value ? 0 : spacerTop.value);
const virtualSpacerBottom = computed(() => shouldShowSkeleton.value ? 0 : spacerBottom.value);

const selectedVisibleItems = computed(() => {
  return currentVisibleItems.value.filter(item => selectedItemUids.value.has(item.uid));
});

const { showSnackbar, snackbarText, copyToClipboard } = useCopyToClipboard();
const { handleRowClick: baseHandleRowClick } = useTableRowClick();

const customFooterProps = computed(() => {
  const start = (page.value - 1) * itemsPerPage.value + 1;
  const end = Math.min(
      (page.value - 1) * itemsPerPage.value + itemsPerPage.value,
      props.totalCount
  );
  return {
    ...props.footerProps,
    itemsPerPage: itemsPerPage.value,
    pageCount: pageCount.value,
    itemsLength: props.totalCount,
    pageText: `${start}-${end} из ${props.totalCount}`,
  };
});

function handleItemSelect({ item, value }: { item: Item; value: boolean }) {
  const newSet = new Set(selectedItemUids.value);
  if (value) {
    newSet.add(item.uid);
    selectedItemsMap.value.set(item.uid, item);
  } else {
    newSet.delete(item.uid);
    selectedItemsMap.value.delete(item.uid);
  }
  selectedItemUids.value = newSet;
}

function handleSelectAllToggle({ value }: { value: boolean }) {
  if (value) {
    const newSet = new Set(selectedItemUids.value);
    const allRealItems = displayItems.value.filter(item => !item._skeleton);

    allRealItems.forEach(item => {
      newSet.add(item.uid);
      selectedItemsMap.value.set(item.uid, item);
    });

    selectedItemUids.value = newSet;
  } else {
    const newSet = new Set(selectedItemUids.value);
    displayItems.value.forEach(item => {
      newSet.delete(item.uid);
      selectedItemsMap.value.delete(item.uid);
    });
    selectedItemUids.value = newSet;
  }
}

function handleRowClick(event: Event, row: any) {
  if (row.item._skeleton || shouldShowSkeleton.value || props.isEditMode) return;
  baseHandleRowClick(event, row);
}

async function handleSave(payload: any) {
  emit('save', payload);
}

function cancelEditing() {
  emit('cancel');
}

function getHeaderTextByIndex(index: number): string {
  const headers = visibleHeadersWithIndex.value;
  return index > 0 && index < headers.length + 1 ? headers[index - 1].text : 'Значение';
}

function handleCopy({ text, header }) {
  copyToClipboard(text, header || 'Значение');
}

function handleFooterUpdate(options: any) {
  if (options.itemsPerPage !== itemsPerPage.value) {
    itemsPerPage.value = options.itemsPerPage;
  }
  if (options.page !== page.value) {
    page.value = options.page;
  }
}

watch(
    () => props.isEditMode,
    isEditing => {
      if (!isEditing) {
        selectedItemUids.value = new Set();
        selectedItemsMap.value.clear();
      }
      setTimeout(() => tableSortingRef.value?.reinitializeSorting(), 0);
    }
);

onMounted(() => {
  nextTick(() => {
    tableSortingRef.value?.reinitializeSorting();
  });
});
</script>

<style lang="sass" scoped>
@import "styles/DataTable"

.table-wrapper
  .improved-table
    :deep(.v-data-table__wrapper)
      overflow-y: auto

.custom-footer
  border-top: thin solid rgba(0, 0, 0, 0.12)
</style>