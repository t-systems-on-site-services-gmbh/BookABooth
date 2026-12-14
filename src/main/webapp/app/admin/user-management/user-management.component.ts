import { computed, type ComputedRef, defineComponent, inject, onMounted, ref } from 'vue';
import axios from 'axios';
import { useRoute, useRouter } from 'vue-router';
import { type IUser } from '@/shared/model/user.model';
import UserService, { type BoothUserDetails } from '@/entities/user/user.service';
import UserManagementService from './user-management.service';
import { useAlertService } from '@/shared/alert/alert.service';

export default defineComponent({
  compatConfig: { MODE: 3 },
  name: 'JhiUserManagementComponent',
  setup() {
    const userManagementService = inject('userManagementService', () => new UserManagementService(), true);
    const userService = inject('userService', () => new UserService());
    const alertService = inject('alertService', () => useAlertService(), true);
    const currentUsername = inject<ComputedRef<string>>('currentUsername');

    const route = useRoute();
    const router = useRouter();

    const users = ref<IUser[]>([]);
    const boothUsersById = ref<Record<number, BoothUserDetails>>({});

    const isLoading = ref(false);
    const loadFailed = ref(false);

    const loginToRemove = ref<string | null>(null);
    const removeUserModal = ref<{ show: () => void; hide: () => void } | null>(null);

    const searchQuery = ref('');
    const companyFilterId = computed(() => (typeof route.query.companyId === 'string' ? route.query.companyId : null));
    const companyFilterName = computed(() => {
      const company = Object.values(boothUsersById.value).find(user => String(user.company?.id) === companyFilterId.value)?.company;
      return company?.name || route.query.companyName || companyFilterId.value;
    });
    const filteredUsers = computed(() => {
      const query = searchQuery.value.trim().toLowerCase();
      if (!query && companyFilterId.value === null) {
        return users.value;
      }
      return users.value.filter(user => {
        const company = boothUsersById.value[user.id]?.company;
        if (companyFilterId.value !== null) {
          return company?.id != null && String(company.id) === companyFilterId.value;
        }
        return [user.login, [user.firstName, user.lastName].filter(Boolean).join(' '), user.email, company?.name].some(value =>
          value?.toLowerCase().includes(query),
        );
      });
    });

    const clearCompanyFilter = () => {
      const query = { ...route.query };
      delete query.companyId;
      delete query.companyName;
      return router.replace({ query });
    };

    const retrieveUsers = async () => {
      isLoading.value = true;
      loadFailed.value = false;
      try {
        const [accounts, boothUsersResponse] = await Promise.all([userManagementService.retrieveAll(), userService().retrieveBoothUsers()]);
        boothUsersById.value = Object.fromEntries(boothUsersResponse.data.map(user => [user.id, user]));
        users.value = accounts.sort(
          (first, second) =>
            Number(second.authorities?.includes('ROLE_ADMIN') ?? false) - Number(first.authorities?.includes('ROLE_ADMIN') ?? false),
        );
      } catch (error) {
        loadFailed.value = true;
        alertService.showError('Die Benutzer konnten nicht geladen werden.');
      } finally {
        isLoading.value = false;
      }
    };

    const handleSyncList = () => {
      retrieveUsers();
    };

    const prepareRemove = (user: IUser) => {
      loginToRemove.value = user.login ?? null;
      removeUserModal.value?.show();
    };

    const closeDialog = () => {
      removeUserModal.value?.hide();
    };

    const deleteUser = async () => {
      if (!loginToRemove.value || loginToRemove.value === currentUsername?.value) {
        return;
      }

      try {
        const response = await userManagementService.remove(loginToRemove.value);
        alertService.showInfo(response.headers['x-bookaboothapp-alert'].toString(), { variant: 'danger' });
        loginToRemove.value = null;
        retrieveUsers();
        closeDialog();
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          alertService.showHttpError(error.response);
        } else {
          alertService.showError('Der Benutzer konnte nicht gelöscht werden.');
        }
      }
    };

    onMounted(retrieveUsers);

    return {
      filteredUsers,
      searchQuery,
      companyFilterId,
      companyFilterName,
      clearCompanyFilter,
      boothUsersById,
      isLoading,
      loadFailed,
      currentUsername,
      loginToRemove,
      removeUserModal,
      retrieveUsers,
      handleSyncList,
      prepareRemove,
      closeDialog,
      deleteUser,
    };
  },
});
