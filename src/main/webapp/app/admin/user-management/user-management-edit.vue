<template>
  <div class="row justify-content-center">
    <div class="col-12 col-md-8">
      <h2 id="myUserLabel">{{ isEditing ? 'Benutzer bearbeiten' : 'Benutzer erstellen' }}</h2>
      <p v-if="isLoading">Benutzer wird geladen …</p>
      <div v-else-if="loadFailed" class="alert alert-danger">Der Benutzer konnte nicht geladen werden.</div>
      <form v-else name="editForm" novalidate @submit.prevent="save()">
        <fieldset :disabled="isSaving">
          <div v-if="isEditing" class="form-group">
            <label for="id">ID</label>
            <input id="id" type="text" class="form-control" :value="userAccount.id" readonly />
          </div>
          <div class="form-group">
            <label for="firstName">Vorname</label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              class="form-control"
              maxlength="50"
              :class="{ valid: !v$.firstName.$invalid, invalid: v$.firstName.$invalid }"
              v-model="v$.firstName.$model"
            />
            <small v-for="error in v$.firstName.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
          <div class="form-group">
            <label for="lastName">Nachname</label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              class="form-control"
              maxlength="50"
              :class="{ valid: !v$.lastName.$invalid, invalid: v$.lastName.$invalid }"
              v-model="v$.lastName.$model"
            />
            <small v-for="error in v$.lastName.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
          <div class="form-group">
            <label for="email">E-Mail</label>
            <input
              id="email"
              name="email"
              type="email"
              class="form-control"
              maxlength="254"
              required
              :class="{ valid: !v$.email.$invalid, invalid: v$.email.$invalid }"
              v-model="v$.email.$model"
            />
            <small v-for="error in v$.email.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
          <div class="form-group">
            <label for="login">Login</label>
            <input
              id="login"
              name="login"
              type="text"
              class="form-control"
              maxlength="50"
              required
              :class="{ valid: !v$.login.$invalid, invalid: v$.login.$invalid }"
              v-model="v$.login.$model"
            />
            <small v-for="error in v$.login.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
          <div class="form-group">
            <label for="phone">Telefon</label>
            <input id="phone" v-model="phone" type="tel" class="form-control" maxlength="20" />
          </div>
          <div class="form-group position-relative">
            <label id="company-label" for="company">Firma</label>
            <div class="input-group">
              <input
                id="company"
                ref="companyInput"
                v-model="companySearch"
                type="text"
                class="form-control"
                placeholder="Firma suchen"
                autocomplete="off"
                role="combobox"
                aria-autocomplete="list"
                :aria-required="companyRequired"
                :class="{ invalid: (companyRequired && companyId === null) || companyUnavailable(companyId) }"
                :aria-expanded="companyDropdownOpen"
                aria-controls="company-options"
                :aria-activedescendant="companyDropdownOpen && activeOption >= 0 ? `company-option-${activeOption}` : undefined"
                @input="
                  companyDropdownOpen = true;
                  activeOption = -1;
                "
                @blur="closeCompanyDropdown()"
                @keydown.down.prevent="moveCompanyOption(1)"
                @keydown.up.prevent="moveCompanyOption(-1)"
                @keydown.enter.prevent="confirmCompanyOption()"
                @keydown.esc.stop.prevent="closeCompanyDropdown()"
              />
              <div class="input-group-append">
                <button
                  type="button"
                  class="btn btn-primary dropdown-toggle"
                  tabindex="-1"
                  aria-label="Firmen anzeigen"
                  :aria-expanded="companyDropdownOpen"
                  aria-controls="company-options"
                  @mousedown.prevent
                  @click="toggleCompanyDropdown()"
                ></button>
              </div>
            </div>
            <div v-show="companyDropdownOpen" class="dropdown-menu show w-100 overflow-auto" style="max-height: 15rem">
              <div id="company-options" role="listbox" aria-labelledby="company-label">
                <div
                  v-for="(option, index) in companyOptions"
                  :id="`company-option-${index}`"
                  :key="option.id ?? 'none'"
                  role="option"
                  class="dropdown-item text-wrap"
                  :class="{ active: index === activeOption }"
                  :aria-selected="index === activeOption"
                  @mousedown.prevent
                  @click="selectCompany(option.id)"
                >
                  {{ option.label }}
                </div>
              </div>
              <span v-if="!companyOptions.length" class="dropdown-item-text text-muted" role="status">Keine Firmen gefunden</span>
            </div>
            <small v-if="companyRequired && companyId === null" class="form-text text-danger">Dieses Feld wird benötigt.</small>
            <small v-else-if="companyUnavailable(companyId)" class="form-text text-danger"
              >Diese Firma ist bereits einem Benutzer zugeordnet.</small
            >
          </div>
          <div class="form-group">
            <label for="authorities">Rolle</label>
            <select
              id="authorities"
              v-model="v$.authorities.$model"
              class="form-control"
              multiple
              required
              :class="{ valid: !v$.authorities.$invalid, invalid: v$.authorities.$invalid }"
            >
              <option v-for="authority in [...authorities].sort()" :key="authority" :value="authority">
                {{ authority === 'ROLE_ADMIN' ? 'Admin' : authority === 'ROLE_USER' ? 'User' : authority }}
              </option>
            </select>
            <small v-for="error in v$.authorities.$errors" :key="error.$uid" class="form-text text-danger">{{ error.$message }}</small>
          </div>
          <div class="custom-control custom-switch mb-3">
            <input id="activated" v-model="userAccount.activated" type="checkbox" class="custom-control-input" />
            <label for="activated" class="custom-control-label">Aktiv</label>
          </div>
        </fieldset>
        <button type="button" class="btn btn-secondary" :disabled="isSaving" @click="previousState()">
          <font-awesome-icon icon="ban"></font-awesome-icon>&nbsp;<span>Abbrechen</span>
        </button>
        <button
          type="submit"
          class="btn btn-primary"
          :disabled="v$.$invalid || isSaving || (companyRequired && companyId === null) || companyUnavailable(companyId)"
        >
          <font-awesome-icon icon="save"></font-awesome-icon>&nbsp;<span>Speichern</span>
        </button>
      </form>
      <button v-if="loadFailed" type="button" class="btn btn-secondary" @click="previousState()">Abbrechen</button>
    </div>
  </div>
</template>

<script lang="ts" src="./user-management-edit.component.ts"></script>
