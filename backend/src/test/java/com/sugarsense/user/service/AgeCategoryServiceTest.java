package com.sugarsense.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.sugarsense.common.exception.ApiException;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class AgeCategoryServiceTest {

    private final AgeCategoryService service = new AgeCategoryService();
    private final LocalDate today = LocalDate.of(2026, 12, 28);

    @Test
    void classifiesAllAgeCategoriesAccurately() {
        // Critical Test #6: child vs adult classification must be deterministic.
        assertEquals("UNKNOWN", service.classify(null, today));
        assertEquals("INFANT", service.classify(today.minusMonths(14), today));
        assertEquals("CHILD", service.classify(today.minusYears(8), today));
        assertEquals("ADOLESCENT", service.classify(today.minusYears(15), today));
        assertEquals("ADULT", service.classify(today.minusYears(30), today));
        assertEquals("OLDER_ADULT", service.classify(today.minusYears(70), today));
    }

    @Test
    void rejectsFutureDateOfBirth() {
        ApiException ex = assertThrows(
            ApiException.class,
            () -> service.classify(today.plusDays(1), today)
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }

    @Test
    void validatesTimezoneIdentifiers() {
        // Critical Test #9: valid IANA timezones only.
        assertEquals("Asia/Kolkata", service.validateTimezone("Asia/Kolkata").getId());
        assertEquals("America/New_York", service.validateTimezone("America/New_York").getId());

        ApiException ex = assertThrows(
            ApiException.class,
            () -> service.validateTimezone("Mars/Olympus")
        );
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }
}
