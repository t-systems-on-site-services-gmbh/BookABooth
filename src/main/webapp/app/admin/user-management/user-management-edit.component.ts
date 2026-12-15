import { computed, defineComponent, inject, nextTick, ref } from 'vue';
import { useVuelidate } from '@vuelidate/core';
import { email, helpers } from '@vuelidate/validators';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';
import UserManagementService from './user-management.service';
import UserService, { type BoothUserDetails } from '@/entities/user/user.service';
import CompanyService from '@/entities/company/company.service';
import { type ICompany } from '@/shared/model/company.model';
import { type IUser } from '@/shared/model/user.model';
import { useValidation } from '@/shared/composables';
import { useAlertService } from '@/shared/alert/alert.service';

export default defineComponent({
  compatConfig: { MODE: 3 },
  name: 'JhiUserManagementEdit',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const userManagementService = inject('userManagementService', () => new UserManagementService(), true);
    const userService = inject('userService', () => new UserService());
    const companyService = inject('companyService', () => new CompanyService());
    const alertService = inject('alertService', () => useAlertService(), true);
    const userAccount = ref<IUser>({ authorities: ['ROLE_USER'], activated: true, langKey: 'de' });
    const boothUser = ref<BoothUserDetails>();
    const phone = ref('');
    const companyId = ref<number | null>(null);
    const companies = ref<ICompany[]>([]);
    const companySearch = ref('');
    const otherBoothUsers = ref<BoothUserDetails[]>([]);
    const adminIds = ref(new Set<number>());
    const companyRequired = computed(() => !userAccount.value.authorities?.includes('ROLE_ADMIN'));
    const companyUnavailable = (id: number | null) =>
      id !== null &&
      companyRequired.value &&
      otherBoothUsers.value.some(user => user.company?.id === id && user.id !== userAccount.value.id && !adminIds.value.has(user.id));
    const companyDropdownOpen = ref(false);
    const companyInput = ref<HTMLInputElement>();
    const activeOption = ref(-1);
    const companyLabel = (company: ICompany) => company.name || String(company.id);
    const selectedCompanyName = computed(() => {
      const company = companies.value.find(item => item.id === companyId.value);
      return company ? companyLabel(company) : '';
    });
    const filteredCompanies = computed(() =>
      companies.value
        .filter(company => company.id != null && !companyUnavailable(company.id))
        .filter(company => companyLabel(company).toLowerCase().includes(companySearch.value.trim().toLowerCase()))
        .sort((a, b) => companyLabel(a).localeCompare(companyLabel(b), 'de')),
    );
    const companyOptions = computed(() => [
      ...(!companyRequired.value && !companySearch.value.trim() ? [{ id: null, label: 'Keine Firma' }] : []),
      ...filteredCompanies.value.map(company => ({ id: company.id ?? null, label: companyLabel(company) })),
    ]);
    const closeCompanyDropdown = () => {
      companyDropdownOpen.value = false;
      activeOption.value = -1;
      companySearch.value = selectedCompanyName.value;
    };
    const openCompanyDropdown = () => {
      companySearch.value = '';
      activeOption.value = -1;
      companyDropdownOpen.value = true;
    };
    const toggleCompanyDropdown = () => {
      if (companyDropdownOpen.value) closeCompanyDropdown();
      else openCompanyDropdown();
      companyInput.value?.focus();
    };
    const selectCompany = (id: number | null) => {
      companyId.value = id;
      closeCompanyDropdown();
      companyInput.value?.focus();
    };
    const moveCompanyOption = async (direction: number) => {
      if (!companyDropdownOpen.value) openCompanyDropdown();
      const last = companyOptions.value.length - 1;
      activeOption.value = direction < 0 && activeOption.value < 0 ? last : Math.max(0, Math.min(last, activeOption.value + direction));
      if (last < 0) activeOption.value = -1;
      await nextTick();
      document.getElementById(`company-option-${activeOption.value}`)?.scrollIntoView({ block: 'nearest' });
    };
    const confirmCompanyOption = () => {
      const option = companyOptions.value[activeOption.value];
      if (companyDropdownOpen.value && option) selectCompany(option.id);
    };
    const authorities = ref<string[]>([]);
    const isLoading = ref(true);
    const isSaving = ref(false);
    const loadFailed = ref(false);
    const isEditing = !!route.params?.userId;
    const previousState = () => router.go(-1);
    const validations = useValidation();
    const rules = {
      login: {
        required: validations.required('Dieses Feld wird benötigt.'),
        maxLength: validations.maxLength('Maximal 50 Zeichen.', 50),
        pattern: helpers.withMessage(
          'Ungültiger Login.',
          helpers.regex(/^(?:[a-zA-Z0-9!$&*+=?^_`{|}~.-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*|[_.@A-Za-z0-9-]+)$/),
        ),
      },
      firstName: { maxLength: validations.maxLength('Maximal 50 Zeichen.', 50) },
      lastName: { maxLength: validations.maxLength('Maximal 50 Zeichen.', 50) },
      authorities: { required: validations.required('Dieses Feld wird benötigt.') },
      email: {
        required: validations.required('Dieses Feld wird benötigt.'),
        email: helpers.withMessage('Ungültige E-Mail-Adresse.', email),
        minLength: validations.minLength('Mindestens 5 Zeichen.', 5),
        maxLength: validations.maxLength('Maximal 254 Zeichen.', 254),
      },
    };
    const v$ = useVuelidate(rules, userAccount);

    const init = async () => {
      try {
        const [roles, companyResponse, boothResponse, accounts] = await Promise.all([
          userManagementService.retrieveAuthorities(),
          companyService().retrieve(),
          userService().retrieveBoothUsers(),
          userManagementService.retrieveAll(),
        ]);
        authorities.value = roles.data;
        companies.value = companyResponse.data;
        otherBoothUsers.value = boothResponse.data;
        adminIds.value = new Set(accounts.filter(user => user.authorities?.includes('ROLE_ADMIN')).map(user => user.id));
        if (isEditing) {
          userAccount.value = (await userManagementService.get(String(route.params.userId))).data;
          boothUser.value = otherBoothUsers.value.find(user => user.id === userAccount.value.id);
          phone.value = boothUser.value?.phone ?? '';
          companyId.value = boothUser.value?.company?.id ?? null;
          companySearch.value = selectedCompanyName.value;
        }
      } catch (error) {
        loadFailed.value = true;
        alertService.showError('Der Benutzer konnte nicht geladen werden.');
      } finally {
        isLoading.value = false;
      }
    };
    init();

    const save = async () => {
      if (isLoading.value || loadFailed.value || isSaving.value) return;
      isSaving.value = true;
      try {
        if (!(await v$.value.$validate())) return;
        if (phone.value.length > 20 || (companyRequired.value && companyId.value === null) || companyUnavailable(companyId.value)) return;
        if (userAccount.value.id == null) {
          const { data } = await userManagementService.create(userAccount.value);
          userAccount.value.id = data.id;
          if (userAccount.value.activated === false) await userManagementService.update(userAccount.value);
        } else {
          await userManagementService.update(userAccount.value);
        }
        try {
          if (boothUser.value) {
            if (phone.value !== (boothUser.value.phone ?? '') || companyId.value !== (boothUser.value.company?.id ?? null)) {
              await userService().updateBoothUserContact(boothUser.value.id, phone.value, companyId.value);
            }
          } else if (companyRequired.value || phone.value || companyId.value !== null) {
            const { data } = await userService().createBoothUser(userAccount.value.id, phone.value, companyId.value);
            boothUser.value = data;
          }
        } catch (error) {
          alertService.showError('Die Benutzerdaten wurden gespeichert, Telefon und Firma jedoch nicht. Bitte erneut versuchen.');
          return;
        }
        alertService.showSuccess(isEditing ? 'Der Benutzer wurde aktualisiert.' : 'Der Benutzer wurde erstellt.');
        previousState();
      } catch (error) {
        if (axios.isAxiosError(error) && error.response) {
          alertService.showHttpError(error.response);
        } else {
          alertService.showError('Der Benutzer konnte nicht gespeichert werden.');
        }
      } finally {
        isSaving.value = false;
      }
    };

    return {
      userAccount,
      authorities,
      companyRequired,
      companyUnavailable,
      phone,
      companyId,
      companySearch,
      companyDropdownOpen,
      closeCompanyDropdown,
      toggleCompanyDropdown,
      selectCompany,
      companyInput,
      activeOption,
      companyOptions,
      moveCompanyOption,
      confirmCompanyOption,
      isLoading,
      isSaving,
      loadFailed,
      isEditing,
      previousState,
      save,
      v$,
    };
  },
});
