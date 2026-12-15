<template>
  <div class="row justify-content-center">
    <div class="col-12 col-md-8">
      <p v-if="isLoading">Benutzer wird geladen …</p>
      <div v-else-if="loadFailed" class="alert alert-danger">Der Benutzer konnte nicht geladen werden.</div>
      <div v-else-if="user">
        <h2 class="jh-entity-heading">Benutzer {{ user.id }}</h2>
        <dl class="row jh-entity-details">
          <dt>Vorname</dt>
          <dd>{{ user.firstName }}</dd>
          <dt>Nachname</dt>
          <dd>{{ user.lastName }}</dd>
          <dt>Login</dt>
          <dd>{{ user.login }}</dd>
          <dt>E-Mail</dt>
          <dd class="text-break">{{ user.email }}</dd>
          <dt>Telefon</dt>
          <dd>{{ boothUser?.phone }}</dd>
          <dt>Firma</dt>
          <dd>
            <router-link v-if="boothUser?.company?.id != null" :to="{ name: 'CompanyView', params: { companyId: boothUser.company.id } }">
              {{ boothUser.company.name || boothUser.company.id }}
            </router-link>
          </dd>
          <dt>Rolle</dt>
          <dd>
            <span
              v-for="authority in [...(user.authorities || [])].sort()"
              :key="authority"
              class="badge mr-1"
              :class="authority === 'ROLE_ADMIN' ? 'badge-primary' : 'badge-secondary'"
            >
              {{ authority === 'ROLE_ADMIN' ? 'Admin' : authority === 'ROLE_USER' ? 'User' : authority }}
            </span>
          </dd>
          <dt>Status</dt>
          <dd>
            <span :class="user.activated ? 'text-success' : 'text-danger'">{{ user.activated ? 'Aktiv' : 'Deaktiviert' }}</span>
          </dd>
          <dt>Erstellt von</dt>
          <dd>{{ user.createdBy }}</dd>
          <dt>Erstellt am</dt>
          <dd>{{ formatDateLong(user.createdDate) }}</dd>
          <dt>Bearbeitet von</dt>
          <dd>{{ user.lastModifiedBy }}</dd>
          <dt>Zuletzt bearbeitet</dt>
          <dd>{{ formatDateLong(user.lastModifiedDate) }}</dd>
        </dl>
      </div>
      <button type="button" @click="previousState()" class="btn btn-info" data-cy="entityDetailsBackButton">
        <font-awesome-icon icon="arrow-left"></font-awesome-icon>&nbsp;<span>Zurück</span>
      </button>
      <router-link
        v-if="user && !isLoading && !loadFailed"
        :to="{ name: 'JhiUserEdit', params: { userId: user.login } }"
        class="btn btn-primary"
      >
        <font-awesome-icon icon="pencil-alt"></font-awesome-icon>&nbsp;<span>Bearbeiten</span>
      </router-link>
    </div>
  </div>
</template>

<script lang="ts" src="./user-management-view.component.ts"></script>
