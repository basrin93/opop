<template>
  <v-select
      :value="value"
      :items="getFilteredUsers"
      :loading="isLoadingUsers"
      item-text="name"
      item-value="uid"
      :placeholder="placeholder"
      :rules="rules"
      :disabled="disabled"
      :dense="dense"
      :clearable="clearable"
      @input="$emit('input', $event)"
      @click:clear="clearSearch"
  >
    <template #prepend-item>
      <SelectSearchField filter-name="users" />
    </template>

    <template #no-data>
      <v-list-item>
        <v-list-item-content>
          <v-list-item-title>
            {{ searchValues.users ? 'Пользователи не найдены' : 'Загрузка пользователей...' }}
          </v-list-item-title>
        </v-list-item-content>
      </v-list-item>
    </template>
  </v-select>
</template>

<script setup lang="ts">
import { computed, onMounted, provide, watch } from 'vue';
import { useUsersStore } from '@/stores/Shared/users';
import { useNotifications } from '@/common/useNotifications';
import { SelectSearchService } from '@/components/ui/Searchbar/SelectSearchService';
import SelectSearchField from '@/components/ui/Searchbar/SelectSearch.vue';

interface Props {
  value: string;
  placeholder?: string;
  rules?: Array<(value: string) => boolean | string>;
  disabled?: boolean;
  dense?: boolean;
  clearable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  placeholder: 'Выберите пользователя',
  rules: () => [],
  disabled: false,
  dense: true,
  clearable: false,
});

const emit = defineEmits<{
  input: [value: string];
}>();

const { showErrorNotification } = useNotifications();
const usersStore = useUsersStore();

const searchService = new SelectSearchService(['users']);
const searchValues = searchService.getSearchValues();

provide('searchService', searchService);
provide('searchValues', searchValues);

const formattedUsers = computed(() => usersStore.formattedUsers);
const isLoadingUsers = computed(() => usersStore.isLoading);

const getFilteredUsers = computed(() => {
  const searchQuery = searchValues.users?.toLowerCase() || '';

  if (!searchQuery) {
    return formattedUsers.value;
  }

  return formattedUsers.value.filter(user => user.name.toLowerCase().includes(searchQuery));
});

const clearSearch = () => {
  searchService.clearSearch('users');
};

const loadUsers = async () => {
  if (formattedUsers.value.length === 0) {
    try {
      await usersStore.fetchUsers();
    } catch (error) {
      showErrorNotification('Ошибка загрузки пользователей');
    }
  }
};

watch(
    () => props.value,
    () => {
      if (props.value && formattedUsers.value.length === 0) {
        loadUsers();
      }
    }
);

onMounted(() => {
  loadUsers();
});
</script>
