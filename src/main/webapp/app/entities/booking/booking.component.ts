import { computed, defineComponent, inject, onMounted, ref, type Ref } from 'vue';

import { useRoute, useRouter } from 'vue-router';

import BookingService from './booking.service';
import { type IBooking } from '@/shared/model/booking.model';
import { useDateFormat } from '@/shared/composables';
import { useAlertService } from '@/shared/alert/alert.service';
import CompanyService from '@/entities/company/company.service';
import type { ICompany } from '@/shared/model/company.model';
import BoothService from '@/entities/booth/booth.service';
import type { IBooth } from '@/shared/model/booth.model';

export default defineComponent({
  compatConfig: { MODE: 3 },
  name: 'Booking',
  setup() {
    const dateFormat = useDateFormat();
    const bookingService = inject('bookingService', () => new BookingService());
    const alertService = inject('alertService', () => useAlertService(), true);

    const bookings: Ref<IBooking[]> = ref([]);

    const companyService = inject('companyService', () => new CompanyService());
    const companies: Ref<ICompany[]> = ref([]);

    const boothService = inject('boothService', () => new BoothService());
    const booths: Ref<IBooth[]> = ref([]);

    const isFetching = ref(false);
    const route = useRoute();
    const router = useRouter();
    const searchQuery = ref(typeof route.query.company === 'string' ? route.query.company : '');
    const companyFilterId = computed(() => (typeof route.query.companyId === 'string' ? route.query.companyId : null));
    const companyFilterName = computed(
      () =>
        companies.value.find(company => String(company.id) === companyFilterId.value)?.name ||
        route.query.companyName ||
        companyFilterId.value,
    );
    const clearCompanyFilter = () => {
      const query = { ...route.query };
      delete query.companyId;
      delete query.companyName;
      return router.replace({ query });
    };

    const clear = () => {};

    const retrieveBookings = async () => {
      isFetching.value = true;
      try {
        const res = await bookingService().retrieve();
        bookings.value = res.data;
      } catch (err) {
        alertService.showHttpError(err.response);
      } finally {
        isFetching.value = false;
      }
    };

    const handleSyncList = () => {
      retrieveBookings();
    };

    onMounted(async () => {
      await retrieveBookings();
    });

    const sortedBookings = computed(() => {
      const statusOrder = ['CONFIRMED', 'PREBOOKED', 'CANCELED'];
      return bookings.value.sort((a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status));
    });

    const filteredBookings = computed(() => {
      const query = searchQuery.value.trim().toLowerCase();
      if (!query && companyFilterId.value === null) {
        return sortedBookings.value;
      }
      return sortedBookings.value.filter(booking => {
        if (companyFilterId.value !== null) {
          return booking.company?.id != null && String(booking.company.id) === companyFilterId.value;
        }
        const company = companies.value.find(company => company.id === booking.company?.id);
        return company?.name?.toLowerCase().includes(query);
      });
    });

    const removeId: Ref<number> = ref(null);
    const removeEntity = ref<any>(null);
    const prepareRemove = (instance: IBooking) => {
      removeId.value = instance.id;
      removeEntity.value.show();
    };
    const closeDialog = () => {
      removeEntity.value.hide();
    };
    const removeBooking = async () => {
      try {
        await bookingService().cancel(removeId.value);
        const message = 'Buchung mit ID ' + removeId.value + ' erfolgreich storniert';
        alertService.showInfo(message, { variant: 'danger' });
        removeId.value = 0;
        retrieveBookings();
        closeDialog();
      } catch (error) {
        alertService.showHttpError(error);
      }
    };
    const initRelationships = () => {
      companyService()
        .retrieve()
        .then(res => {
          companies.value = res.data;
        });
      boothService()
        .retrieve()
        .then(res => {
          booths.value = res.data;
        });
    };

    initRelationships();

    return {
      bookings,
      handleSyncList,
      isFetching,
      retrieveBookings,
      clear,
      ...dateFormat,
      removeId,
      removeEntity,
      prepareRemove,
      closeDialog,
      removeBooking,
      filteredBookings,
      companies,
      booths,
      searchQuery,
      companyFilterId,
      companyFilterName,
      clearCompanyFilter,
    };
  },
});
