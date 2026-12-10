<template>
  <div class="row justify-content-center">
    <div class="col-12 col-md-8">
      <h2 id="bookaboothApp.company.home.createOrEditLabel" data-cy="CompanyCreateUpdateHeading">
        {{ company.id ? 'Firma bearbeiten' : 'Firma erstellen' }}
      </h2>
      <p v-if="isLoading">Firma wird geladen …</p>
      <div v-else-if="companyLoadFailed" class="alert alert-danger">Die Firma konnte nicht geladen werden.</div>
      <form v-else name="editForm" novalidate @submit.prevent="save()" @keydown.enter="handleEnterKey">
        <fieldset :disabled="isSaving">
          <div v-if="company.id" class="form-group">
            <label for="id">ID</label>
            <input id="id" type="text" class="form-control" :value="company.id" readonly />
          </div>
          <div class="form-group">
            <label for="company-name">Firmenname</label>
            <input
              id="company-name"
              type="text"
              class="form-control"
              name="name"
              data-cy="name"
              placeholder="Name des Unternehmens"
              required
              :class="{ valid: !v$.name.$invalid, invalid: v$.name.$invalid }"
              v-model="v$.name.$model"
            />
            <small v-for="error in v$.name.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
          <div class="form-group">
            <label for="company-description">Beschreibung</label>
            <textarea
              id="company-description"
              rows="4"
              class="form-control"
              name="description"
              placeholder="Beschreibung des Unternehmens"
              data-cy="description"
              maxlength="1024"
              :class="{ invalid: v$.description.$error }"
              v-model="v$.description.$model"
            ></textarea>
            <small v-for="error in v$.description.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
          <div class="form-group">
            <label for="company-logo">Unternehmenslogo (max. 10 MB)</label>
            <div class="d-flex flex-column flex-sm-row align-items-sm-center">
              <div class="flex-shrink-0 mr-sm-5 mb-2 mb-sm-0" style="width: 230px; max-width: 100%">
                <img
                  v-if="logoPreviewSource && !logoLoadFailed"
                  :key="logoPreviewSource"
                  :src="logoPreviewSource"
                  alt="Unternehmenslogo"
                  class="img-thumbnail"
                  style="width: 100%; aspect-ratio: 1; object-fit: contain"
                  @error="logoLoadFailed = true"
                />
                <div
                  v-else
                  class="border rounded bg-light text-muted d-flex flex-column align-items-center justify-content-center text-center p-3"
                  style="width: 100%; aspect-ratio: 1"
                >
                  <font-awesome-icon icon="building" size="2x" class="mb-2" />
                  <small>{{ logoLoadFailed ? 'Logo konnte nicht geladen werden.' : 'Kein Logo vorhanden' }}</small>
                </div>
              </div>
              <div class="flex-grow-1" style="min-width: 0">
                <input
                  id="company-logo"
                  type="file"
                  class="form-control-file"
                  accept="image/*"
                  :disabled="isReadingLogo"
                  @change="selectLogo"
                />
                <small v-if="!selectedLogoData && company.logo" class="form-text text-muted text-break">
                  Gespeicherter Dateipfad: {{ company.logo }}
                </small>
                <small v-if="logoSelectionError" class="form-text text-danger">{{ logoSelectionError }}</small>
              </div>
            </div>
          </div>
          <h4 class="mt-4">Rechnungsanschrift</h4>
          <b-alert
            :show="billingAddressWarning && !billingWarningDismissed"
            variant="warning"
            dismissible
            @dismissed="billingWarningDismissed = true"
          >
            <font-awesome-icon icon="triangle-exclamation" />
            Hinweis: Der Firmenname ist nicht in Adresszeile 1 enthalten. Bitte überprüfen Sie die Rechnungsanschrift.
          </b-alert>
          <div class="row">
            <div class="col-md-7">
              <div class="form-group">
                <label for="company-billingAddressRow1">Adresszeile 1</label>
                <input
                  id="company-billingAddressRow1"
                  type="text"
                  class="form-control"
                  name="billingAddressRow1"
                  placeholder="Firmenname"
                  data-cy="billingAddressRow1"
                  maxlength="255"
                  :class="{ invalid: v$.billingAddressRow1.$error }"
                  v-model="v$.billingAddressRow1.$model"
                />
                <small v-for="error in v$.billingAddressRow1.$errors" :key="error.$uid" class="form-text text-danger">{{
                  error.$message
                }}</small>
              </div>
              <div class="form-group">
                <label for="company-billingAddressRow2">Adresszeile 2</label>
                <input
                  id="company-billingAddressRow2"
                  type="text"
                  class="form-control"
                  name="billingAddressRow2"
                  placeholder="Zusatzinformationen (z. B. Abteilung)"
                  data-cy="billingAddressRow2"
                  maxlength="255"
                  :class="{ invalid: v$.billingAddressRow2.$error }"
                  v-model="v$.billingAddressRow2.$model"
                />
                <small v-for="error in v$.billingAddressRow2.$errors" :key="error.$uid" class="form-text text-danger">{{
                  error.$message
                }}</small>
              </div>
              <div class="form-group">
                <label for="company-billingAddressRow3">Adresszeile 3</label>
                <input
                  id="company-billingAddressRow3"
                  type="text"
                  class="form-control"
                  name="billingAddressRow3"
                  placeholder="Zusatzinformationen"
                  data-cy="billingAddressRow3"
                  maxlength="255"
                  :class="{ invalid: v$.billingAddressRow3.$error }"
                  v-model="v$.billingAddressRow3.$model"
                />
                <small v-for="error in v$.billingAddressRow3.$errors" :key="error.$uid" class="form-text text-danger">{{
                  error.$message
                }}</small>
              </div>
              <div class="form-group">
                <label for="company-billingAddressRow4">Adresszeile 4</label>
                <input
                  id="company-billingAddressRow4"
                  type="text"
                  class="form-control"
                  name="billingAddressRow4"
                  placeholder="z. B. Straße und Hausnummer oder Postfach"
                  data-cy="billingAddressRow4"
                  maxlength="255"
                  :class="{ invalid: v$.billingAddressRow4.$error }"
                  v-model="v$.billingAddressRow4.$model"
                />
                <small v-for="error in v$.billingAddressRow4.$errors" :key="error.$uid" class="form-text text-danger">{{
                  error.$message
                }}</small>
              </div>
              <div class="row">
                <div class="form-group col-md-6">
                  <label for="company-billingZipCode">PLZ</label>
                  <input
                    id="company-billingZipCode"
                    type="text"
                    class="form-control"
                    name="billingZipCode"
                    placeholder="PLZ"
                    data-cy="billingZipCode"
                    maxlength="255"
                    :class="{ invalid: v$.billingZipCode.$error }"
                    v-model="v$.billingZipCode.$model"
                  />
                  <small v-for="error in v$.billingZipCode.$errors" :key="error.$uid" class="form-text text-danger">{{
                    error.$message
                  }}</small>
                </div>
                <div class="form-group col-md-6">
                  <label for="company-billingCity">Ort</label>
                  <input
                    id="company-billingCity"
                    type="text"
                    class="form-control"
                    name="billingCity"
                    placeholder="Ort"
                    data-cy="billingCity"
                    maxlength="255"
                    :class="{ invalid: v$.billingCity.$error }"
                    v-model="v$.billingCity.$model"
                  />
                  <small v-for="error in v$.billingCity.$errors" :key="error.$uid" class="form-text text-danger">{{
                    error.$message
                  }}</small>
                </div>
              </div>
            </div>
            <div class="col-md-5">
              <p>Vorschau der Rechnungsanschrift</p>
              <div class="alert alert-secondary text-break" style="white-space: pre-line">{{ billingAddressPreview }}</div>
            </div>
          </div>
          <h4 class="mt-4">Verwaltung</h4>
          <div class="custom-control custom-switch mb-3">
            <input
              id="company-waitingList"
              type="checkbox"
              class="custom-control-input"
              data-cy="waitingList"
              v-model="company.waitingList"
            />
            <label class="custom-control-label" for="company-waitingList">Warteliste</label>
          </div>
          <div class="custom-control custom-switch mb-3">
            <input
              id="company-exhibitorList"
              type="checkbox"
              class="custom-control-input"
              data-cy="exhibitorList"
              :checked="company.exhibitorList"
              @click.prevent="confirmExhibitorListChange"
            />
            <label class="custom-control-label" for="company-exhibitorList">Freigabe Ausstellerliste</label>
          </div>
          <div class="form-group">
            <label for="company-comment">Bemerkung (wird für Rechnung übernommen)</label>
            <textarea
              id="company-comment"
              rows="4"
              class="form-control"
              name="comment"
              placeholder="Bemerkung"
              data-cy="comment"
              maxlength="1024"
              :class="{ invalid: v$.comment.$error }"
              v-model="v$.comment.$model"
            ></textarea>
            <small v-for="error in v$.comment.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
        </fieldset>
        <div v-if="logoUploadFailed" class="alert alert-warning">
          Die Firmendaten wurden gespeichert, aber das Logo konnte nicht hochgeladen werden. Bitte erneut speichern.
        </div>
        <button
          type="button"
          id="cancel-save"
          data-cy="entityCreateCancelButton"
          class="btn btn-secondary mr-2"
          :disabled="isSaving"
          @click="previousState()"
        >
          <font-awesome-icon icon="ban" />&nbsp;<span>Abbrechen</span>
        </button>
        <button
          type="submit"
          id="save-entity"
          data-cy="entityCreateSaveButton"
          class="btn btn-primary"
          :disabled="v$.$invalid || isSaving || isReadingLogo || !!logoSelectionError"
        >
          <font-awesome-icon icon="save" />&nbsp;<span>Speichern</span>
        </button>
      </form>
      <b-modal
        ref="leaveModal"
        title="Nicht gespeicherte Änderungen"
        centered
        cancel-title="Weiter bearbeiten"
        ok-title="Änderungen verwerfen"
        ok-variant="danger"
        @ok="discardChanges"
        @hidden="resolveNavigation"
      >
        <p class="mb-0">Sie haben nicht gespeicherte Änderungen. Wenn Sie diese Seite verlassen, gehen diese Änderungen verloren.</p>
      </b-modal>
      <b-modal
        ref="exhibitorListModal"
        :title="company.exhibitorList ? 'Freigabe für die Ausstellerliste widerrufen' : 'Freigabe für die Ausstellerliste erteilen'"
        :ok-title="company.exhibitorList ? 'Freigabe widerrufen' : 'Freigabe erteilen'"
        cancel-title="Abbrechen"
        ok-variant="danger"
        centered
        size="lg"
        @ok="toggleExhibitorList"
      >
        <p>
          Dieses Feld wird normalerweise vom Unternehmen selbst ausgefüllt. Bitte stellen Sie sicher, dass die Änderung mit dem
          Einverständnis des Unternehmens erfolgt.
        </p>
        <div class="border rounded px-3 pt-2 pb-3" style="background-color: #eef0f2; border-left: 3px solid #6c757d !important">
          <small class="d-block text-muted text-right mb-1">Beispieldarstellung der Einwilligung im Benutzerprofil</small>
          <p class="mb-2">Freigabe Ausstellerliste</p>
          <div class="d-flex align-items-start">
            <input type="checkbox" checked disabled aria-label="Beispiel einer erteilten Freigabe" class="mt-1 mr-2" />
            <span>
              Hiermit bestätige ich, dass mein Unternehmen öffentlich auf der Ausstellerliste und der Standauswahl während des
              Buchungsprozesses erscheinen darf. Dritte sehen dadurch den Firmennamen, die Firmenbeschreibung, das Logo und den gebuchten
              Stand. Wurde noch keine Buchung getätigt oder eine bestehende Buchung storniert, können diese Informationen nicht eingesehen
              werden. Eine Standbuchung kann auch ohne die Freigabe Ausstellerliste erfolgen.
            </span>
          </div>
        </div>
      </b-modal>
      <button v-if="companyLoadFailed" type="button" class="btn btn-secondary" @click="previousState()">Zurück</button>
    </div>
  </div>
</template>
<script lang="ts" src="./company-update.component.ts"></script>
