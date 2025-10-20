import { computed, ref } from 'vue';

export function usePagination() {
  const page = ref(1);
  const itemsPerPage = ref(10);
  const count = ref(0);

  const footerProps = ref({
    itemsPerPageOptions: [10, 25, 50, 75, 100, 200],
    itemsPerPageText: 'Показать по',
  });

  const maxPage = computed(() => Math.ceil(count.value / itemsPerPage.value) || 1);

  function savePaginationSettings(): void {
    try {
      sessionStorage.setItem('table-pagination', JSON.stringify({
        itemsPerPage: itemsPerPage.value,
      }));
    } catch (error) {
      console.error('Ошибка сохранения настроек пагинации:', error);
    }
  }

  function loadPaginationSettings(): void {
    try {
      const saved = sessionStorage.getItem('table-pagination');
      if (saved) {
        const parsed = JSON.parse(saved);
        itemsPerPage.value = parsed.itemsPerPage || 10;
      }
    } catch (error) {
      console.error('Ошибка загрузки настроек пагинации:', error);
    }
  }

  function resetToFirstPage(): void {
    page.value = 1;
  }

  function setPageSafe(newPage: number): void {
    page.value = Math.max(1, Math.min(newPage, maxPage.value));
  }

  function setItemsPerPage(newItemsPerPage: number): void {
    itemsPerPage.value = newItemsPerPage;
    page.value = 1;
    savePaginationSettings();
  }

  function updateCount(newCount: number): void {
    count.value = newCount;

    const newMaxPage = Math.ceil(newCount / itemsPerPage.value) || 1;
    if (page.value > newMaxPage && newMaxPage > 0) {
      page.value = newMaxPage;
    }
  }

  return {
    page,
    itemsPerPage,
    count,
    maxPage,
    footerProps,
    loadPaginationSettings,
    resetToFirstPage,
    setPageSafe,
    setItemsPerPage,
    updateCount,
  };
}