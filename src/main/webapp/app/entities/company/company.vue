<template>
  <div>
    <h2 id="page-heading" data-cy="CompanyHeading">
      <span id="company-heading">Firmenverwaltung</span>
    </h2>
    <div class="d-flex justify-content-end">
      <button class="btn btn-info mr-2" v-on:click="handleSyncList" :disabled="isFetching">
        <font-awesome-icon icon="sync" :spin="isFetching"></font-awesome-icon> <span>Liste aktualisieren</span>
      </button>
      <router-link :to="{ name: 'CompanyCreate' }" custom v-slot="{ navigate }">
        <button
          @click="navigate"
          id="jh-create-entity"
          data-cy="entityCreateButton"
          class="btn btn-primary jh-create-entity create-company"
        >
          <font-awesome-icon icon="plus"></font-awesome-icon>
          <span>Firma erstellen</span>
        </button>
      </router-link>
    </div>
    <div class="d-flex justify-content-end my-3">
      <input
        type="search"
        class="form-control"
        placeholder="Nach Firmenname, Beschreibung oder Rechnungsanschrift suchen"
        aria-label="Nach Firmenname, Beschreibung oder Rechnungsanschrift suchen"
        v-model="searchQuery"
      />
    </div>
    <div class="alert alert-warning" v-if="!isFetching && filteredCompanies.length === 0">
      <span>Keine Firmen gefunden</span>
    </div>
    <div class="table-responsive" v-if="filteredCompanies.length > 0">
      <table class="table table-striped" aria-labelledby="company-heading">
        <thead>
          <tr>
            <th scope="col"><span>ID</span></th>
            <th scope="col"><span>Firma</span></th>
            <th scope="col"><span>Beschreibung</span></th>
            <th scope="col"><span>Rechnungsanschrift</span></th>
            <th scope="col" class="text-center"><span>Benutzer</span></th>
            <th scope="col" class="text-center"><span>Buchungen</span></th>
            <th scope="col" class="text-center"><span>Warteliste</span></th>
            <th scope="col"><span>Freigabe Ausstellerliste</span></th>
            <th scope="col"><span>Bemerkung</span></th>
            <th scope="col"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="company in filteredCompanies" :key="company.id" data-cy="entityTable">
            <td class="align-middle">
              <router-link :to="{ name: 'CompanyView', params: { companyId: company.id } }">{{ company.id }}</router-link>
            </td>
            <td class="align-middle">
              <div class="d-flex align-items-center">
                <div class="company-logo border rounded bg-white shadow-sm mr-3">
                  <font-awesome-icon icon="building" class="text-muted" />
                  <button
                    v-if="company.logo"
                    :key="company.logo"
                    type="button"
                    class="company-logo-button border-0 p-0"
                    :aria-label="'Logo anzeigen: ' + company.name"
                    @click="showLogo(company)"
                  >
                    <img :src="company.logo" alt="" loading="lazy" @error="onLogoError" />
                  </button>
                </div>
                <span class="clamped-text">{{ company.name }}</span>
              </div>
            </td>
            <td class="align-middle">
              <div class="clamped-text">{{ company.description }}</div>
            </td>
            <td class="align-middle">
              <div class="clamped-text">
                <div v-if="company.billingAddressRow1">{{ company.billingAddressRow1 }}</div>
                <div v-if="company.billingAddressRow2">{{ company.billingAddressRow2 }}</div>
                <div v-if="company.billingAddressRow3">{{ company.billingAddressRow3 }}</div>
                <div v-if="company.billingAddressRow4">{{ company.billingAddressRow4 }}</div>
                <div>{{ company.billingZipCode }} {{ company.billingCity }}</div>
              </div>
            </td>
            <td class="align-middle text-center text-nowrap">
              <router-link
                :to="{ name: 'JhiUser', query: { companyId: company.id, companyName: company.name } }"
                class="font-weight-normal"
              >
                <font-awesome-icon icon="users" size="sm" /> {{ userCounts === null ? '—' : userCounts[company.id ?? -1] || 0 }}
              </router-link>
            </td>
            <td class="align-middle text-center text-nowrap">
              <router-link
                :to="{ name: 'Booking', query: { companyId: company.id, companyName: company.name } }"
                class="font-weight-normal"
              >
                <font-awesome-icon icon="calendar" size="sm" /> {{ bookingCounts === null ? '—' : bookingCounts[company.id ?? -1] || 0 }}
              </router-link>
            </td>
            <td class="align-middle">
              <div class="d-flex justify-content-center">
                <div class="custom-control custom-switch" style="transform: scale(1.25)">
                  <input
                    type="checkbox"
                    class="custom-control-input"
                    :id="'waitingList-' + company.id"
                    :checked="company.waitingList"
                    :disabled="isFetching || company.id == null || updatingWaitingList.has(company.id)"
                    :aria-label="'Warteliste: ' + company.name"
                    @change="toggleWaitingList(company, $event)"
                  />
                  <label class="custom-control-label" :for="'waitingList-' + company.id"></label>
                </div>
              </div>
            </td>
            <td class="align-middle">
              <span :class="company.exhibitorList ? 'text-success' : 'text-danger'">
                {{ company.exhibitorList ? 'Ja' : 'Nein' }}
              </span>
            </td>
            <td class="align-middle">
              <div class="clamped-text">{{ company.comment }}</div>
            </td>
            <td class="text-right align-middle">
              <div class="btn-group">
                <router-link
                  :to="{ name: 'CompanyView', params: { companyId: company.id } }"
                  class="btn btn-info btn-sm details"
                  data-cy="entityDetailsButton"
                >
                  <font-awesome-icon icon="eye"></font-awesome-icon>
                  <span class="d-none d-md-inline">Details</span>
                </router-link>
                <router-link
                  :to="{ name: 'CompanyEdit', params: { companyId: company.id } }"
                  class="btn btn-primary btn-sm edit"
                  data-cy="entityEditButton"
                >
                  <font-awesome-icon icon="pencil-alt"></font-awesome-icon>
                  <span class="d-none d-md-inline">Bearbeiten</span>
                </router-link>
                <b-button v-on:click="prepareRemove(company)" variant="danger" class="btn btn-sm" data-cy="entityDeleteButton">
                  <font-awesome-icon icon="times"></font-awesome-icon>
                  <span class="d-none d-md-inline">Löschen</span>
                </b-button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <b-modal ref="logoModal" id="company-logo-modal" :title="selectedLogo?.name || 'Firmenlogo'" centered size="lg" hide-footer>
      <div v-if="selectedLogo" class="text-center">
        <img :src="selectedLogo.logo" :alt="selectedLogo.name || 'Firmenlogo'" class="company-logo-preview" />
      </div>
    </b-modal>
    <b-modal ref="removeEntity" id="removeEntity">
      <template #modal-title>
        <span id="bookaboothApp.company.delete.question" data-cy="companyDeleteDialogHeading">Löschen bestätigen</span>
      </template>
      <div class="modal-body">
        <p id="jhi-delete-company-heading">Soll die Firma {{ removeId }} wirklich dauerhaft gelöscht werden?</p>
      </div>
      <template #modal-footer>
        <div>
          <button type="button" class="btn btn-secondary" v-on:click="closeDialog()">Abbrechen</button>
          <button
            type="button"
            class="btn btn-primary"
            id="jhi-confirm-delete-company"
            data-cy="entityConfirmDeleteButton"
            v-on:click="removeCompany()"
          >
            Löschen
          </button>
        </div>
      </template>
    </b-modal>
  </div>
</template>

<script lang="ts" src="./company.component.ts"></script>

<style scoped>
.clamped-text {
  display: -webkit-box;
  min-width: 110px;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
}

.company-logo {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 90px;
  width: 90px;
  height: 64px;
  overflow: hidden;
}

.company-logo-button {
  position: absolute;
  inset: 0;
  background-color: #fff;
  cursor: pointer;
}

.company-logo-button img {
  width: 100%;
  height: 100%;
  padding: 6px;
  object-fit: contain;
  background-color: #fff;
}

.company-logo-preview {
  width: 100%;
  height: 65vh;
  object-fit: contain;
}
</style>
