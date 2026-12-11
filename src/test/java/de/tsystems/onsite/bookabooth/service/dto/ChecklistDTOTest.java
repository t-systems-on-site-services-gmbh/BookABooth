package de.tsystems.onsite.bookabooth.service.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ChecklistDTOTest {

    private ChecklistDTO checklist;

    @BeforeEach
    void setUp() {
        checklist = new ChecklistDTO();
        checklist.setVerified(true);
        checklist.setAddress(true);
        checklist.setPhoneNumber(true);
        checklist.setLogo(true);
        checklist.setCompanyDescription(true);
    }

    @Test
    void shouldBeCompleteWhenAllFieldsAreProvided() {
        assertThat(checklist.isMandatoryComplete()).isTrue();
    }

    @Test
    void shouldBeCompleteWithoutLogoAndCompanyDescription() {
        checklist.setLogo(false);
        checklist.setCompanyDescription(false);

        assertThat(checklist.isMandatoryComplete()).isTrue();
    }

    @Test
    void shouldBeIncompleteWithoutVerifiedAccount() {
        checklist.setVerified(false);

        assertThat(checklist.isMandatoryComplete()).isFalse();
    }

    @Test
    void shouldBeIncompleteWithoutAddress() {
        checklist.setAddress(false);

        assertThat(checklist.isMandatoryComplete()).isFalse();
    }

    @Test
    void shouldBeIncompleteWithoutPhoneNumber() {
        checklist.setPhoneNumber(false);

        assertThat(checklist.isMandatoryComplete()).isFalse();
    }
}
