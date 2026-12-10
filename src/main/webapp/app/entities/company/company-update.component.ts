import { computed, defineComponent, inject, onBeforeUnmount, ref, watch } from 'vue';
import { onBeforeRouteLeave, onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router';
import { useVuelidate } from '@vuelidate/core';
import axios from 'axios';

import CompanyService from './company.service';
import { useValidation } from '@/shared/composables';
import { useAlertService } from '@/shared/alert/alert.service';
import { type ICompany, Company } from '@/shared/model/company.model';

export default defineComponent({
  compatConfig: { MODE: 3 },
  name: 'CompanyUpdate',
  setup() {
    const companyService = inject('companyService', () => new CompanyService());
    const alertService = inject('alertService', () => useAlertService(), true);
    const route = useRoute();
    const router = useRouter();

    const company = ref<ICompany>(new Company());
    const isSaving = ref(false);
    const isLoading = ref(false);
    const companyLoadFailed = ref(false);

    const isReadingLogo = ref(false);
    const selectedLogoData = ref('');
    const logoSelectionError = ref('');
    const logoUploadFailed = ref(false);
    const logoLoadFailed = ref(false);

    const billingWarningDismissed = ref(false);

    const exhibitorListModal = ref<{ show: () => void } | null>(null);
    const leaveModal = ref<{ show: () => void } | null>(null);
    let resolvePendingNavigation: ((leave: boolean) => void) | undefined;
    let discardConfirmed = false;

    const logoPreviewSource = computed(() => {
      if (selectedLogoData.value) {
        return selectedLogoData.value;
      }
      const path = company.value.logo?.replace(/\\/g, '/') || '';
      return path && !/^(https?:\/\/|\/)/i.test(path) ? `/${path}` : path;
    });

    watch(logoPreviewSource, () => (logoLoadFailed.value = false));

    const billingAddressPreview = computed(() => {
      const { billingAddressRow1, billingAddressRow2, billingAddressRow3, billingAddressRow4, billingZipCode, billingCity } = company.value;
      return [
        billingAddressRow1,
        billingAddressRow2,
        billingAddressRow3,
        billingAddressRow4,
        [billingZipCode, billingCity].filter(Boolean).join(' '),
      ]
        .filter(Boolean)
        .join('\n');
    });
    const billingAddressWarning = computed(() => {
      const companyName = company.value.name?.trim().toLowerCase();
      const firstAddressLine = company.value.billingAddressRow1?.trim().toLowerCase();
      return Boolean(companyName && firstAddressLine && !firstAddressLine.includes(companyName));
    });
    const validations = useValidation();
    const maxLength = (length: number) => validations.maxLength(`Dieses Feld darf max. ${length} Zeichen lang sein.`, length);
    const validationRules = {
      name: {
        required: validations.required('Bitte geben Sie einen Firmennamen ein.'),
        maxLength: validations.maxLength('Der Firmenname darf nicht länger als 100 Zeichen sein.', 100),
      },
      description: { maxLength: maxLength(1024) },
      comment: { maxLength: maxLength(1024) },
      billingAddressRow1: { maxLength: maxLength(255) },
      billingAddressRow2: { maxLength: maxLength(255) },
      billingAddressRow3: { maxLength: maxLength(255) },
      billingAddressRow4: { maxLength: maxLength(255) },
      billingZipCode: { maxLength: maxLength(255) },
      billingCity: { maxLength: maxLength(255) },
    };
    const v$ = useVuelidate(validationRules, company);

    const getCompanySnapshot = () => {
      const entries = Object.entries(company.value)
        .filter(([, value]) => value != null && value !== '')
        .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey));
      return JSON.stringify(Object.fromEntries(entries));
    };
    const savedCompanySnapshot = ref(getCompanySnapshot());
    const hasUnsavedChanges = computed(
      () => getCompanySnapshot() !== savedCompanySnapshot.value || !!selectedLogoData.value || isReadingLogo.value,
    );

    const previousState = () => router.go(-1);

    const showError = (error: unknown) => {
      if (axios.isAxiosError(error) && error.response) {
        alertService.showHttpError(error.response);
      } else {
        alertService.showError('Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.');
      }
    };

    const retrieveCompany = async (id: number) => {
      isLoading.value = true;
      try {
        company.value = await companyService().find(id);
        savedCompanySnapshot.value = getCompanySnapshot();
      } catch (error) {
        companyLoadFailed.value = true;
        showError(error);
      } finally {
        isLoading.value = false;
      }
    };

    const save = async () => {
      if (isSaving.value || isLoading.value || companyLoadFailed.value || isReadingLogo.value || logoSelectionError.value) {
        return;
      }
      isSaving.value = true;
      logoUploadFailed.value = false;
      try {
        if (!(await v$.value.$validate())) {
          return;
        }
        const isExistingCompany = company.value.id != null;
        company.value = await (isExistingCompany ? companyService().update(company.value) : companyService().create(company.value));
        savedCompanySnapshot.value = getCompanySnapshot();
        if (selectedLogoData.value) {
          try {
            company.value = await companyService().uploadImage(String(company.value.id), selectedLogoData.value.split(',')[1]);
          } catch (error) {
            logoUploadFailed.value = true;
            showError(error);
            return;
          }
        }
        selectedLogoData.value = '';
        savedCompanySnapshot.value = getCompanySnapshot();
        alertService.showSuccess(isExistingCompany ? 'Die Firma wurde aktualisiert.' : 'Die Firma wurde erstellt.');
        previousState();
      } catch (error) {
        showError(error);
      } finally {
        isSaving.value = false;
      }
    };

    const selectLogo = (event: Event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      selectedLogoData.value = '';
      logoSelectionError.value = '';
      if (!file) {
        return;
      }
      if (!file.type.startsWith('image/')) {
        logoSelectionError.value = 'Bitte wählen Sie eine unterstützte Bilddatei aus.';
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        logoSelectionError.value = 'Das Unternehmenslogo darf nicht größer als 10 MB sein.';
        return;
      }
      isReadingLogo.value = true;
      const reader = new FileReader();
      reader.onload = () => {
        selectedLogoData.value = String(reader.result);
      };
      reader.onerror = () => {
        logoSelectionError.value = 'Die Datei konnte nicht gelesen werden.';
      };
      reader.onloadend = () => {
        isReadingLogo.value = false;
      };
      reader.readAsDataURL(file);
    };

    const confirmExhibitorListChange = () => exhibitorListModal.value?.show();
    const toggleExhibitorList = () => {
      company.value.exhibitorList = !company.value.exhibitorList;
    };

    const confirmNavigation = () => {
      if (isSaving.value && hasUnsavedChanges.value) {
        return false;
      }
      if (!hasUnsavedChanges.value) {
        return true;
      }
      if (resolvePendingNavigation || !leaveModal.value) {
        return false;
      }
      discardConfirmed = false;
      return new Promise<boolean>(resolve => {
        resolvePendingNavigation = resolve;
        leaveModal.value?.show();
      });
    };
    const discardChanges = () => {
      discardConfirmed = true;
    };
    const resolveNavigation = () => {
      resolvePendingNavigation?.(discardConfirmed);
      resolvePendingNavigation = undefined;
    };
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (hasUnsavedChanges.value || isSaving.value) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    const handleEnterKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (event.isComposing || !(target instanceof HTMLInputElement) || !target.form) {
        return;
      }

      if (target.type === 'checkbox') {
        event.preventDefault();
        if (!event.repeat) {
          target.click();
        }
        return;
      }

      if (target.type !== 'text') {
        return;
      }

      event.preventDefault();
      const controls = Array.from(target.form.querySelectorAll<HTMLElement>('input, textarea, select, button, [tabindex]')).filter(
        element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length > 0,
      );
      controls[controls.indexOf(target) + 1]?.focus();
    };

    onBeforeRouteLeave(confirmNavigation);
    onBeforeRouteUpdate(async (to, from) => {
      if (to.params.companyId === from.params.companyId) {
        return true;
      }
      if (!(await confirmNavigation())) {
        return false;
      }
      company.value = new Company();
      selectedLogoData.value = '';
      logoSelectionError.value = '';
      logoUploadFailed.value = false;
      companyLoadFailed.value = false;
      billingWarningDismissed.value = false;
      savedCompanySnapshot.value = getCompanySnapshot();
      v$.value.$reset();
      if (to.params.companyId) {
        await retrieveCompany(Number(to.params.companyId));
      }
      return true;
    });

    watch(
      () => hasUnsavedChanges.value || isSaving.value,
      shouldPreventUnload => {
        if (shouldPreventUnload) {
          window.addEventListener('beforeunload', handleBeforeUnload);
        } else {
          window.removeEventListener('beforeunload', handleBeforeUnload);
        }
      },
    );
    onBeforeUnmount(() => window.removeEventListener('beforeunload', handleBeforeUnload));

    if (route.params?.companyId) {
      retrieveCompany(Number(route.params.companyId));
    }

    return {
      company,
      isSaving,
      isLoading,
      companyLoadFailed,
      v$,
      isReadingLogo,
      selectedLogoData,
      logoPreviewSource,
      logoLoadFailed,
      logoSelectionError,
      logoUploadFailed,
      selectLogo,
      billingAddressPreview,
      billingAddressWarning,
      billingWarningDismissed,
      exhibitorListModal,
      confirmExhibitorListChange,
      toggleExhibitorList,
      leaveModal,
      discardChanges,
      resolveNavigation,
      handleEnterKey,
      previousState,
      save,
    };
  },
});
