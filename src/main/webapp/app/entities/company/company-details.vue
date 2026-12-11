<template>
  <div class="row justify-content-center">
    <div class="col-8">
      <p v-if="isLoading">Firma wird geladen …</p>
      <div v-else-if="companyLoadFailed" class="alert alert-danger">Die Firma konnte nicht geladen werden.</div>
      <div v-else-if="company">
        <h2 class="jh-entity-heading" data-cy="companyDetailsHeading"><span>Firma</span> {{ company.id }}</h2>
        <dl class="row jh-entity-details">
          <dt>
            <span>Name</span>
          </dt>
          <dd>
            <span>{{ company.name }}</span>
          </dd>
          <dt>
            <span>Beschreibung</span>
          </dt>
          <dd>
            <span>{{ company.description }}</span>
          </dd>
          <dt>
            <span>Logo</span>
          </dt>
          <dd style="min-width: 0">
            <div class="d-flex flex-wrap align-items-center" style="gap: 16px">
              <img
                v-if="logoSource && !logoLoadFailed"
                :src="logoSource"
                alt="Logo"
                class="border"
                :style="{ width: `${logoPreviewWidth}px` }"
                style="max-width: 100%; height: auto"
                @load="resizeLogoPreview"
                @error="logoLoadFailed = true"
              />
              <div
                v-else
                class="border rounded bg-light text-muted d-flex flex-column align-items-center justify-content-center text-center p-2"
                :style="{ width: logoLoadFailed ? '150px' : '100px' }"
                style="max-width: 100%; aspect-ratio: 1"
              >
                <font-awesome-icon icon="building" size="2x" class="mb-2" />
                <small>{{ logoLoadFailed ? 'Logo konnte nicht geladen werden.' : 'Kein Logo vorhanden' }}</small>
              </div>
              <small v-if="company.logo" class="text-muted text-break" style="min-width: 0; flex: 1 1 120px">
                Gespeicherter Dateipfad: {{ company.logo }}
              </small>
            </div>
          </dd>
          <dt>
            <span>Rechnungsanschrift</span>
          </dt>
          <dd>
            <span style="white-space: pre-line">{{ billingAddressPreview }}</span>
          </dd>
          <dt>
            <span>Warteliste</span>
          </dt>
          <dd>
            <span :class="company.waitingList ? 'text-success' : 'text-danger'">{{ company.waitingList ? 'Ja' : 'Nein' }}</span>
          </dd>
          <dt>
            <span>Freigabe Ausstellerliste</span>
          </dt>
          <dd>
            <span :class="company.exhibitorList ? 'text-success' : 'text-danger'">{{ company.exhibitorList ? 'Ja' : 'Nein' }}</span>
          </dd>
          <dt>
            <span>Bemerkung</span>
          </dt>
          <dd>
            <span>{{ company.comment }}</span>
          </dd>
        </dl>
        <button type="submit" v-on:click.prevent="navigateBack()" class="btn btn-info" data-cy="entityDetailsBackButton">
          <font-awesome-icon icon="arrow-left"></font-awesome-icon>&nbsp;<span>Zurück</span>
        </button>
        <router-link v-if="company.id" :to="{ name: 'CompanyEdit', params: { companyId: company.id } }" custom v-slot="{ navigate }">
          <button @click="navigate" class="btn btn-primary">
            <font-awesome-icon icon="pencil-alt"></font-awesome-icon>&nbsp;<span>Bearbeiten</span>
          </button>
        </router-link>
      </div>
      <button v-if="companyLoadFailed" type="button" @click="navigateBack()" class="btn btn-info">
        <font-awesome-icon icon="arrow-left"></font-awesome-icon>&nbsp;<span>Zurück</span>
      </button>
    </div>
  </div>
</template>

<script lang="ts" src="./company-details.component.ts"></script>
