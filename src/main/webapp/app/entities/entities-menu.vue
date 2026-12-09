<template>
  <div>
    <b-dropdown-item to="/system">
      <font-awesome-icon icon="asterisk" />
      <span>Standbuchung freischalten/sperren</span>
    </b-dropdown-item>
    <b-dropdown-item to="/location">
      <font-awesome-icon icon="asterisk" />
      <span>Lagepläne</span>
    </b-dropdown-item>
    <b-dropdown-item to="/booth">
      <font-awesome-icon icon="asterisk" />
      <span>Messestände</span>
    </b-dropdown-item>
    <b-dropdown-item to="/service-package">
      <font-awesome-icon icon="asterisk" />
      <span>Service Pakete</span>
    </b-dropdown-item>
    <b-dropdown-item to="/booking">
      <font-awesome-icon icon="asterisk" />
      <span>Buchungen</span>
    </b-dropdown-item>
    <b-dropdown-item to="/waitinglist">
      <font-awesome-icon icon="asterisk" />
      <span>Warteliste</span>
    </b-dropdown-item>
    <b-dropdown-item to="/admin/user-management">
      <font-awesome-icon icon="asterisk" />
      <span>Benutzer</span>
    </b-dropdown-item>
    <b-dropdown-item to="/company">
      <font-awesome-icon icon="asterisk" />
      <span>Firmen</span>
    </b-dropdown-item>
    <b-dropdown-item to="/privacy-policy">
      <font-awesome-icon icon="asterisk" />
      <span>Datenschutzerklärung aktualisieren</span>
    </b-dropdown-item>
    <!-- jhipster-needle-add-entity-to-menu - JHipster will add entities to the menu here -->
  </div>
</template>

<script lang="ts" src="./entities-menu.component.ts"></script>
