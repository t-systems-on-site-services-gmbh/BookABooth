<template>
  <div>
    <h2 id="page-heading" data-cy="BoothHeading">
      <span id="booth-heading">Stand buchen</span>
    </h2>

    <div v-if="!isFetching && !system.enabled" class="alert alert-danger">Die Standbuchung ist systemseitig nicht freigegeben.</div>
    <div v-else-if="!isFetching && !isBookingAllowed" class="alert alert-danger">
      Es fehlen Daten von Ihnen. Prüfen Sie die Checkliste auf der <a href="/">Startseite</a>.
    </div>
    <div v-if="boothId !== null && boothId > 0" class="alert alert-success">
      Sie haben Stand {{ bookedBoothLocation }} - {{ booths.find(b => b.id === boothId)?.title }} gebucht.
      <span v-if="myBooking != null">
        <br />Kosten: {{ formatCurrency(myBooking.price) }} <br />Buchungsdatum: {{ formatDate(myBooking.confirmed) }}
      </span>
    </div>
    <br />
    <label for="location" class="">Ort:</label>
    <br />
    <select id="location" class="custom-select mb-3 width-on-pc" v-model="selectedLocation">
      <option v-for="location in locations" :key="location.id" :value="location" class="width-on-pc">{{ location.location }}</option>
    </select>
    <br />
    <div class="row">
      <b-modal size="lg" ref="lageplan-modal" hide-footer title="Lageplan">
        <div class="col-12 mb-3 mb-md-0" v-if="selectedLocation">
          <img :src="selectedLocation.imageUrl" width="100%" />
        </div>
        <div class="d-flex justify-content-end">
          <b-button type="submit" class="btn btn-success ml-3" id="confirmLageplan" @click="hideLageplanModal()"> Ok </b-button>
        </div>
      </b-modal>
      <div class="col-12 col-md-3 mb-3 mb-md-0" v-if="selectedLocation">
        <img :src="selectedLocation.imageUrl" width="100%" @click="showLageplanModal()" />
      </div>

      <br />
      <div class="alert alert-warning" v-if="!isFetching && booths && booths.length === 0">
        <span>Keine Stände gefunden</span>
      </div>
      <div class="col-md-9" v-if="booths && booths.length > 0">
        <div class="form-check mb-3 d-none d-md-block">
          <input id="showOnlyAvailable" v-model="showOnlyAvailable" class="form-check-input" type="checkbox" />
          <label class="form-check-label" for="showOnlyAvailable">Nur freie anzeigen</label>
        </div>

        <div class="table-responsive">
          <table class="table table-striped" aria-describedby="booths">
            <thead>
              <tr>
                <th scope="row"><span>Name</span></th>
                <th scope="row" class="d-none d-md-table-cell"><span>Deckenhöhe in m</span></th>
                <th scope="row" class="d-none d-md-table-cell"><span>Ort</span></th>
                <th scope="row" class="d-none d-md-table-cell"><span>Beschreibungen</span></th>
                <th scope="row" class="d-none d-md-table-cell"><span>Preis</span></th>
                <th scope="row"><span>Firma</span></th>
                <th scope="row"></th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="booth in filteredBooths"
                :key="booth.id"
                data-cy="entityTable"
                :class="{
                  'booked-booth': booth.id === boothId,
                  'available-booth': booth.id !== boothId && booth.available && !unavailableBooths.some(b => b.id === booth.id),
                }"
              >
                <td>{{ booth.title }}</td>
                <td class="d-none d-md-table-cell">{{ booth.ceilingHeight }}</td>
                <td class="d-none d-md-table-cell">
                  <div v-if="booth.location">
                    {{ locations.find(l => l.id == booth.location.id)?.location }}
                  </div>
                </td>
                <td class="d-none d-md-table-cell">
                  <span v-for="servicePackage in booth.servicePackages" :key="servicePackage.id">
                    {{ servicePackages.find(sp => sp.id == servicePackage.id)?.description }}
                    <br />
                  </span>
                </td>
                <td class="d-none d-md-table-cell">
                  <span>{{ formatCurrency(calculatePrice(booth)) }}</span>
                </td>
                <td>{{ booth.companyName }}</td>
                <td class="text-right">
                  <div class="btn-group">
                    <button
                      v-if="booth.available"
                      @click="displayConfirmationModal(booth)"
                      class="btn btn-primary btn-sm edit"
                      data-cy="entityEditButton"
                      :disabled="
                        !booth.available ||
                        unavailableBooths?.find(b => b.id === booth.id) ||
                        !isBookingAllowed ||
                        (boothId != null && boothId > 0)
                      "
                    >
                      <font-awesome-icon icon="store"></font-awesome-icon>
                      <span class="d-none d-md-inline">Stand buchen</span>
                    </button>
                    <button v-else class="btn btn-light btn-sm" disabled>
                      <font-awesome-icon icon="lock"></font-awesome-icon>
                      <span class="d-none d-md-inline">Stand gesperrt</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
  <b-modal ref="confirmation-modal" hide-footer title="Buchung bestätigen" @hidden="resetConfirmationModal">
    <div class="d-block text-left">
      <p>Sind Sie sich sicher, dass Sie diesen Stand kostenpflichtig buchen wollen?</p>
      <p>
        Stand: {{ selectedBooth.title }}<br />
        Kosten: {{ formatCurrency(calculatePrice(selectedBooth)) }}<br />
      </p>
      <p>
        Es fallen Stornogebühren in Höhe von {{ 100 - system.cancellationReimbursement }}% des Buchungspreises an. Bei einer Stornierung
        nach dem {{ formatDate(system.cancellationReimbursementUntil) }} wird der gesamte Betrag fällig.
      </p>
      <p class="m-4">
        <input class="form-check-input" type="checkbox" id="confirmConditions" v-model="v$.confirmConditions.$model" />
        <label class="form-check-label" for="confirmConditions"
          >Ich habe die <b-link @click="showInfoModal()">Ausstellerbedingungen</b-link> gelesen und akzeptiert.</label
        ><br />
        <input class="form-check-input" type="checkbox" id="confirmSafety" v-model="v$.confirmSafety.$model" />
        <label class="form-check-label" for="confirmSafety"
          >Ich habe die <b-link @click="showSafetyModal()">Sicherheitshinweise</b-link> gelesen und akzeptiert.</label
        >
      </p>
    </div>
    <div class="d-flex justify-content-end">
      <b-button class="btn btn-secondary" @click="abortBooking(currentBooking.id)">Abbrechen</b-button>
      <b-button
        :disabled="!v$.confirmConditions.$model || !v$.confirmSafety.$model"
        type="submit"
        class="btn btn-success ml-3"
        id="confirmBooking"
        @click="confirmBooking(currentBooking.id)"
      >
        Buchung bestätigen
      </b-button>
    </div>
  </b-modal>
  <b-modal size="xl" ref="ausstellerinfo-modal" hide-footer title="Ausstellerbedingungen">
    <div class="d-block text-left">
      <ausstellerinfo></ausstellerinfo>
    </div>
    <div class="d-flex justify-content-end">
      <b-button type="submit" class="btn btn-success ml-3" id="confirmInfo" @click="hideInfoModal()"> Ok </b-button>
    </div>
  </b-modal>
  <b-modal size="xl" ref="sicherheitshinweise-modal" hide-footer title="Sicherheitshinweise">
    <div class="d-block text-left">
      <sicherheitshinweise></sicherheitshinweise>
    </div>
    <div class="d-flex justify-content-end">
      <b-button type="submit" class="btn btn-success ml-3" id="confirmSafety" @click="hideSafetyModal()"> Ok </b-button>
    </div>
  </b-modal>
</template>

<script lang="ts" src="./bookabooth.component.ts"></script>

<style lang="scss" scoped>
.width-on-pc {
  @media (min-width: 768px) {
    width: 25%;
  }
}

.available-booth > td {
  background-color: #e8f5e9;
}

.booked-booth > td {
  background-color: #fff3cd;
}
</style>
