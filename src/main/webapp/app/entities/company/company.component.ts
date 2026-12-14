import { computed, defineComponent, inject, onMounted, ref, type Ref } from 'vue';

import CompanyService from './company.service';
import BookingService from '../booking/booking.service';
import UserService from '../user/user.service';
import { type ICompany } from '@/shared/model/company.model';
import { useAlertService } from '@/shared/alert/alert.service';

export default defineComponent({
  compatConfig: { MODE: 3 },
  name: 'Company',
  setup() {
    const companyService = inject('companyService', () => new CompanyService());
    const bookingService = inject('bookingService', () => new BookingService());
    const userService = inject('userService', () => new UserService());
    const alertService = inject('alertService', () => useAlertService(), true);

    const companies: Ref<ICompany[]> = ref([]);

    const searchQuery = ref('');
    const filteredCompanies = computed(() => {
      const query = searchQuery.value.trim().toLowerCase();
      if (!query) {
        return companies.value;
      }
      return companies.value.filter(company =>
        [
          company.name,
          company.description,
          [
            company.billingAddressRow1,
            company.billingAddressRow2,
            company.billingAddressRow3,
            company.billingAddressRow4,
            company.billingZipCode,
            company.billingCity,
          ]
            .filter(Boolean)
            .join(' '),
        ].some(value => value?.toLowerCase().includes(query)),
      );
    });
    const userCounts = ref<Record<number, number> | null>(null);
    const bookingCounts = ref<Record<number, number> | null>(null);
    const isFetching = ref(false);
    const updatingWaitingList = ref(new Set<number>());

    const selectedLogo = ref<ICompany | null>(null);
    const logoModal = ref<{ show: () => void } | null>(null);

    const removeId = ref<number | null>(null);
    const removeEntity = ref<{ show: () => void; hide: () => void } | null>(null);

    const countByCompany = (entries: { company?: ICompany | null }[]): Record<number, number> => {
      const counts: Record<number, number> = {};
      for (const entry of entries) {
        const id = entry.company?.id;
        if (id != null) {
          counts[id] = (counts[id] || 0) + 1;
        }
      }
      return counts;
    };

    const retrieveCounts = async () => {
      userCounts.value = null;
      bookingCounts.value = null;

      await Promise.all([
        userService()
          .retrieveBoothUsers()
          .then(res => {
            userCounts.value = countByCompany(res.data);
          })
          .catch(error => alertService.showHttpError(error.response)),
        bookingService()
          .retrieve()
          .then(res => {
            bookingCounts.value = countByCompany(res.data);
          })
          .catch(error => alertService.showHttpError(error.response)),
      ]);
    };

    const retrieveCompanies = async () => {
      isFetching.value = true;

      try {
        const res = await companyService().retrieve();
        companies.value = res.data;
        await retrieveCounts();
      } catch (err) {
        alertService.showHttpError(err.response);
      } finally {
        isFetching.value = false;
      }
    };

    const handleSyncList = () => {
      retrieveCompanies();
    };

    const prepareRemove = (instance: ICompany) => {
      if (instance.id == null) {
        return;
      }

      removeId.value = instance.id;
      removeEntity.value?.show();
    };

    const closeDialog = () => {
      removeEntity.value?.hide();
    };

    const removeCompany = async () => {
      if (removeId.value == null) {
        return;
      }

      try {
        await companyService().delete(removeId.value);
        const message = 'Die Firma mit der ID ' + removeId.value + ' wurde gelöscht.';
        alertService.showSuccess(message);
        removeId.value = null;
        retrieveCompanies();
        closeDialog();
      } catch (error) {
        alertService.showHttpError(error.response);
      }
    };

    const onLogoError = (event: Event): void => {
      if (event.target instanceof HTMLImageElement) {
        const button = event.target.closest('button');
        if (button) {
          button.hidden = true;
        } else {
          event.target.hidden = true;
        }
      }
    };

    const showLogo = (company: ICompany) => {
      if (!company.logo) {
        return;
      }

      selectedLogo.value = company;
      logoModal.value?.show();
    };

    const toggleWaitingList = async (company: ICompany, event: Event) => {
      const id = company.id;

      if (id == null || updatingWaitingList.value.has(id)) {
        return;
      }

      updatingWaitingList.value.add(id);

      try {
        const updated = await companyService().partialUpdate({
          id,
          waitingList: !company.waitingList,
        });
        company.waitingList = updated.waitingList;
      } catch (error) {
        if (event.target instanceof HTMLInputElement) {
          event.target.checked = Boolean(company.waitingList);
        }
        alertService.showHttpError(error.response);
      } finally {
        updatingWaitingList.value.delete(id);
      }
    };

    onMounted(async () => {
      await retrieveCompanies();
    });

    return {
      searchQuery,
      filteredCompanies,
      companies,
      userCounts,
      bookingCounts,
      isFetching,
      updatingWaitingList,
      removeId,
      removeEntity,
      retrieveCompanies,
      handleSyncList,
      prepareRemove,
      closeDialog,
      removeCompany,
      selectedLogo,
      logoModal,
      showLogo,
      onLogoError,
      toggleWaitingList,
    };
  },
});
