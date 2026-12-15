import { defineComponent, inject, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import UserManagementService from './user-management.service';
import UserService, { type BoothUserDetails } from '@/entities/user/user.service';
import { type IUser } from '@/shared/model/user.model';
import { useDateFormat } from '@/shared/composables';
import { useAlertService } from '@/shared/alert/alert.service';

export default defineComponent({
  compatConfig: { MODE: 3 },
  name: 'JhiUserManagementView',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const userManagementService = inject('userManagementService', () => new UserManagementService(), true);
    const userService = inject('userService', () => new UserService());
    const alertService = inject('alertService', () => useAlertService(), true);
    const user = ref<IUser>();
    const boothUser = ref<BoothUserDetails>();
    const isLoading = ref(true);
    const loadFailed = ref(false);
    const previousState = () => router.go(-1);

    const retrieveUser = async () => {
      try {
        const [account, boothUsers] = await Promise.all([
          userManagementService.get(String(route.params.userId)),
          userService().retrieveBoothUsers(),
        ]);
        const accountData: IUser = account.data;
        boothUser.value = boothUsers.data.find(item => item.id === accountData.id);
        user.value = accountData;
      } catch (error) {
        loadFailed.value = true;
        alertService.showError('Der Benutzer konnte nicht geladen werden.');
      } finally {
        isLoading.value = false;
      }
    };
    retrieveUser();

    return { user, boothUser, isLoading, loadFailed, previousState, formatDateLong: useDateFormat().formatDateLong };
  },
});
