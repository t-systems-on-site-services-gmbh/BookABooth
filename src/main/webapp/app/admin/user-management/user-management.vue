<template>
  <div>
    <h2>
      <span id="user-management-page-heading" data-cy="userManagementPageHeading">Benutzerverwaltung</span>
    </h2>
    <div class="d-flex justify-content-end">
      <button class="btn btn-info mr-2" v-on:click="handleSyncList" :disabled="isLoading">
        <font-awesome-icon icon="sync" :spin="isLoading"></font-awesome-icon> <span>Liste aktualisieren</span>
      </button>
      <router-link custom v-slot="{ navigate }" :to="{ name: 'JhiUserCreate' }">
        <button @click="navigate" class="btn btn-primary jh-create-entity">
          <font-awesome-icon icon="plus"></font-awesome-icon> <span>Benutzer erstellen</span>
        </button>
      </router-link>
    </div>
    <div v-if="companyFilterId === null" class="d-flex justify-content-end my-3">
      <input
        type="search"
        class="form-control"
        placeholder="Nach Login, Name, E-Mail oder Firma suchen"
        aria-label="Nach Login, Name, E-Mail oder Firma suchen"
        v-model="searchQuery"
      />
    </div>
    <div v-else class="d-flex align-items-center my-3">
      <span class="text-muted mr-2">Firma: {{ companyFilterName }}</span>
      <button type="button" class="close float-none" aria-label="Firmenfilter entfernen" @click="clearCompanyFilter">
        <span aria-hidden="true">&times;</span>
      </button>
    </div>
    <div v-if="!isLoading && !loadFailed && !filteredUsers.length" class="alert alert-warning">Keine Benutzer gefunden</div>
    <div class="table-responsive" v-if="filteredUsers.length">
      <table class="table table-striped" aria-labelledby="user-management-page-heading">
        <thead>
          <tr>
            <th scope="col">ID</th>
            <th scope="col">Name</th>
            <th scope="col">E-Mail</th>
            <th scope="col">Login</th>
            <th scope="col">Telefon</th>
            <th scope="col">Firma</th>
            <th scope="col">Rolle</th>
            <th scope="col">Status</th>
            <th scope="col"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="user in filteredUsers" :key="user.id" :id="user.login">
            <td class="align-middle">
              <router-link :to="{ name: 'JhiUserView', params: { userId: user.login } }">{{ user.id }}</router-link>
            </td>
            <td class="align-middle">{{ [user.firstName, user.lastName].filter(Boolean).join(' ') }}</td>
            <td class="align-middle jhi-user-email text-break">{{ user.email }}</td>
            <td class="align-middle">{{ user.login }}</td>
            <td class="align-middle">{{ boothUsersById[user.id]?.phone }}</td>
            <td class="align-middle">
              <router-link
                v-if="boothUsersById[user.id]?.company?.id != null"
                :to="{ name: 'CompanyView', params: { companyId: boothUsersById[user.id].company.id } }"
                >{{ boothUsersById[user.id].company.name || boothUsersById[user.id].company.id }}</router-link
              >
            </td>
            <td class="align-middle text-nowrap">
              <div v-for="authority in [...(user.authorities || [])].sort()" :key="authority">
                <span class="badge" :class="authority === 'ROLE_ADMIN' ? 'badge-primary' : 'badge-secondary'">
                  {{ authority === 'ROLE_ADMIN' ? 'Admin' : authority === 'ROLE_USER' ? 'User' : authority }}
                </span>
              </div>
            </td>
            <td class="align-middle">
              <span :class="user.activated ? 'text-success' : 'text-danger'">{{ user.activated ? 'Aktiv' : 'Deaktiviert' }}</span>
            </td>
            <td class="text-right align-middle">
              <div class="btn-group">
                <router-link :to="{ name: 'JhiUserView', params: { userId: user.login } }" class="btn btn-info btn-sm details">
                  <font-awesome-icon icon="eye"></font-awesome-icon>
                  <span class="d-none d-md-inline">Details</span>
                </router-link>
                <router-link :to="{ name: 'JhiUserEdit', params: { userId: user.login } }" class="btn btn-primary btn-sm edit">
                  <font-awesome-icon icon="pencil-alt"></font-awesome-icon>
                  <span class="d-none d-md-inline">Bearbeiten</span>
                </router-link>
                <b-button
                  v-on:click="prepareRemove(user)"
                  variant="danger"
                  class="btn btn-sm delete"
                  :disabled="currentUsername === user.login"
                >
                  <font-awesome-icon icon="times"></font-awesome-icon>
                  <span class="d-none d-md-inline">Löschen</span>
                </b-button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <b-modal ref="removeUserModal" id="removeUser" title="Löschen bestätigen">
      <div class="modal-body">
        <p id="jhi-delete-user-heading">Sind Sie sicher, dass Sie den Benutzer {{ loginToRemove }} löschen möchten?</p>
      </div>
      <template #modal-footer>
        <div>
          <button type="button" class="btn btn-secondary" v-on:click="closeDialog()">Abbrechen</button>
          <button type="button" class="btn btn-primary" id="confirm-delete-user" v-on:click="deleteUser()">Löschen</button>
        </div>
      </template>
    </b-modal>
  </div>
</template>

<script lang="ts" src="./user-management.component.ts"></script>
