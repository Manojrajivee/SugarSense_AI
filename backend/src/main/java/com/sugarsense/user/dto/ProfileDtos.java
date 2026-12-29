package com.sugarsense.user.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

public final class ProfileDtos {
    private ProfileDtos() {}

    public record UpsertProfileRequest(
        @NotBlank @Size(max = 150) String fullName,
        LocalDate dateOfBirth,
        @Pattern(regexp = "^(MALE|FEMALE|OTHER|PREFER_NOT_TO_SAY)?$", message = "Invalid sex value")
        String sex,
        @DecimalMin(value = "30.0", message = "Height must be >= 30 cm")
        @DecimalMax(value = "300.0", message = "Height must be <= 300 cm")
        BigDecimal heightCm,
        @DecimalMin(value = "1.0", message = "Weight must be >= 1 kg")
        @DecimalMax(value = "500.0", message = "Weight must be <= 500 kg")
        BigDecimal weightKg,
        @Pattern(
            regexp = "^(SEDENTARY|LIGHT|MODERATE|ACTIVE|VERY_ACTIVE)?$",
            message = "Invalid activity level"
        )
        String activityLevel,
        @NotBlank @Size(max = 64) String timezone
    ) {}

    public record UpdatePreferencesRequest(
        @Pattern(regexp = "^(en|ta)$", message = "Supported languages: en, ta")
        String preferredLanguage,
        Boolean easyMode,
        Boolean voiceEnabled,
        @Pattern(regexp = "^(LIGHT|DARK|SYSTEM)$", message = "Supported themes: LIGHT, DARK, SYSTEM")
        String theme
    ) {}

    public record ProfileView(
        UUID id,
        String fullName,
        LocalDate dateOfBirth,
        String sex,
        BigDecimal heightCm,
        BigDecimal weightKg,
        String activityLevel,
        String timezone,
        String ageCategory
    ) {}

    public record PreferencesView(
        String preferredLanguage,
        boolean easyMode,
        boolean voiceEnabled,
        String theme
    ) {}

    public record MeProfileResponse(
        boolean profileCompleted,
        ProfileView profile,
        PreferencesView preferences,
        String ageCategory,
        LocalDate localDateToday
    ) {}
}
