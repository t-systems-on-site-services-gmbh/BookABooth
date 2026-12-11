import { computed, defineComponent, inject, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';

import CompanyService from './company.service';
import { type ICompany } from '@/shared/model/company.model';
import { useAlertService } from '@/shared/alert/alert.service';

export default defineComponent({
  compatConfig: { MODE: 3 },
  name: 'CompanyDetails',
  setup() {
    const companyService = inject('companyService', () => new CompanyService());
    const alertService = inject('alertService', () => useAlertService(), true);

    const route = useRoute();
    const router = useRouter();

    const company = ref<ICompany | null>(null);
    const isLoading = ref(false);
    const companyLoadFailed = ref(false);
    const logoLoadFailed = ref(false);
    const logoPreviewWidth = ref(250);

    const logoSource = computed(() => {
      const path = company.value?.logo?.replace(/\\/g, '/') || '';
      return path && !/^(https?:\/\/|\/)/i.test(path) ? `/${path}` : path;
    });

    const resizeLogoPreview = (event: Event) => {
      const image = event.target;
      if (image instanceof HTMLImageElement && image.naturalWidth && image.naturalHeight) {
        logoPreviewWidth.value = (250 * image.naturalWidth) / Math.max(image.naturalWidth, image.naturalHeight);
      }
    };

    const billingAddressPreview = computed(() => {
      if (!company.value) {
        return '';
      }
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

    const navigateBack = () => router.go(-1);

    const retrieveCompany = async (companyId: number) => {
      isLoading.value = true;
      try {
        company.value = await companyService().find(companyId);
      } catch (error) {
        companyLoadFailed.value = true;
        if (axios.isAxiosError(error) && error.response) {
          alertService.showHttpError(error.response);
        }
      } finally {
        isLoading.value = false;
      }
    };

    if (route.params?.companyId) {
      retrieveCompany(Number(route.params.companyId));
    }

    return {
      company,
      isLoading,
      companyLoadFailed,
      logoSource,
      logoLoadFailed,
      logoPreviewWidth,
      resizeLogoPreview,
      billingAddressPreview,
      navigateBack,
    };
  },
});
