package com.sugarsense.user.service;

import com.sugarsense.common.exception.ApiException;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

@Service
public class AgeCategoryService {

    public ZoneId validateTimezone(String timezoneId) {
        if (timezoneId == null || timezoneId.isBlank() || !ZoneId.getAvailableZoneIds().contains(timezoneId.trim())) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_TIMEZONE",
                "Invalid IANA timezone identifier (e.g. Asia/Kolkata)."
            );
        }
        return ZoneId.of(timezoneId.trim());
    }

    public String classify(LocalDate dateOfBirth, LocalDate today) {
        if (dateOfBirth == null) {
            return "UNKNOWN";
        }
        if (dateOfBirth.isAfter(today)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "FUTURE_DATE_OF_BIRTH",
                "Date of birth cannot be in the future."
            );
        }
        int years = Period.between(dateOfBirth, today).getYears();
        if (years < 2) {
            return "INFANT";
        }
        if (years < 13) {
            return "CHILD";
        }
        if (years < 18) {
            return "ADOLESCENT";
        }
        if (years < 65) {
            return "ADULT";
        }
        return "OLDER_ADULT";
    }
}
