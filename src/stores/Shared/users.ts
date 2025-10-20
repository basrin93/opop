import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import UsersService from '@/services/Stock/api/Shared/UsersService';

interface User {
    uid: string;
    login: string;
    employee_display: string;
    is_blocked: boolean;
    role: string;
}

interface LoadingFlags {
    isLoading: boolean;
    hasData: boolean;
}

export const useUsersStore = defineStore('users', () => {
    const users = ref<User[]>([]);
    const loadingState = ref<LoadingFlags>({
        isLoading: false,
        hasData: false,
    });

    const activeUsers = computed(() => users.value.filter(user => !user.is_blocked));

    const formattedUsers = computed(() =>
        activeUsers.value.map(user => ({
            uid: user.uid,
            name: user.employee_display,
        }))
    );

    const isLoading = computed(() => loadingState.value.isLoading);

    async function fetchUsers() {
        if (loadingState.value.isLoading || loadingState.value.hasData) {
            return;
        }

        try {
            loadingState.value.isLoading = true;

            const response = await UsersService.fetchUsers();
            users.value = response;
            loadingState.value.hasData = true;
        } catch (error) {
            console.error('Ошибка загрузки пользователей:', error);
            throw error;
        } finally {
            loadingState.value.isLoading = false;
        }
    }

    function clearUsers() {
        users.value = [];
        loadingState.value = {
            isLoading: false,
            hasData: false,
        };
    }

    return {
        users,
        activeUsers,
        formattedUsers,
        isLoading,
        fetchUsers,
        clearUsers,
    };
});