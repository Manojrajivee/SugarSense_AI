package com.sugarsense.user.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.user.dto.ProfileDtos.MeProfileResponse;
import com.sugarsense.user.dto.ProfileDtos.PreferencesView;
import com.sugarsense.user.dto.ProfileDtos.ProfileView;
import com.sugarsense.user.dto.ProfileDtos.UpdatePreferencesRequest;
import com.sugarsense.user.dto.ProfileDtos.UpsertProfileRequest;
import com.sugarsense.user.entity.UserPreferences;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserPreferencesRepository;
import com.sugarsense.user.repository.UserProfileRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    private static final String DEFAULT_TIMEZONE = "Asia/Kolkata";

    private final UserProfileRepository profileRepository;
    private final UserPreferencesRepository preferencesRepository;
    private final AgeCategoryService ageCategoryService;

    public ProfileService(
        UserProfileRepository profileRepository,
        UserPreferencesRepository preferencesRepository,
        AgeCategoryService ageCategoryService
    ) {
        this.profileRepository = profileRepository;
        this.preferencesRepository = preferencesRepository;
        this.ageCategoryService = ageCategoryService;
    }

    @Transactional(readOnly = true)
    public MeProfileResponse getMyProfile(UUID userId) {
        Optional<UserProfile> maybeProfile = profileRepository.findByUserIdAndPrimaryTrue(userId);
        if (maybeProfile.isEmpty()) {
            LocalDate today = LocalDate.now(ZoneId.of(DEFAULT_TIMEZONE));
            return new MeProfileResponse(
                false,
                null,
                new PreferencesView("en", false, false, "SYSTEM"),
                "UNKNOWN",
                today
            );
        }

        UserProfile profile = maybeProfile.get();
        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        LocalDate today = LocalDate.now(zone);
        String ageCategory = ageCategoryService.classify(profile.getDateOfBirth(), today);
        UserPreferences prefs = preferencesRepository.findById(profile.getId())
            .orElseGet(() -> defaultPreferences(profile.getId()));

        return new MeProfileResponse(
            true,
            toProfileView(profile, ageCategory),
            toPreferencesView(prefs),
            ageCategory,
            today
        );
    }

    @Transactional
    public MeProfileResponse upsertMyProfile(UUID userId, UpsertProfileRequest request) {
        ZoneId zone = ageCategoryService.validateTimezone(request.timezone());
        LocalDate today = LocalDate.now(zone);
        String ageCategory = ageCategoryService.classify(request.dateOfBirth(), today);

        UserProfile profile = profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseGet(() -> {
                UserProfile p = new UserProfile();
                p.setUserId(userId);
                p.setPrimary(true);
                return p;
            });

        profile.setFullName(request.fullName().trim());
        profile.setDateOfBirth(request.dateOfBirth());
        profile.setSex(blankToNull(request.sex()));
        profile.setHeightCm(request.heightCm());
        profile.setWeightKg(request.weightKg());
        profile.setActivityLevel(blankToNull(request.activityLevel()));
        profile.setTimezone(zone.getId());

        UserProfile saved = profileRepository.save(profile);
        UserPreferences prefs = preferencesRepository.findById(saved.getId())
            .orElseGet(() -> preferencesRepository.save(defaultPreferences(saved.getId())));

        return new MeProfileResponse(
            true,
            toProfileView(saved, ageCategory),
            toPreferencesView(prefs),
            ageCategory,
            today
        );
    }

    @Transactional
    public PreferencesView updateMyPreferences(UUID userId, UpdatePreferencesRequest request) {
        UserProfile profile = profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "PROFILE_NOT_COMPLETED",
                "Complete profile onboarding before saving preferences."
            ));

        UserPreferences prefs = preferencesRepository.findById(profile.getId())
            .orElseGet(() -> defaultPreferences(profile.getId()));

        // Only update provided fields — switching language never resets other data (Critical Test #7).
        if (request.preferredLanguage() != null) {
            prefs.setPreferredLanguage(request.preferredLanguage());
        }
        if (request.easyMode() != null) {
            prefs.setEasyMode(request.easyMode());
        }
        if (request.voiceEnabled() != null) {
            prefs.setVoiceEnabled(request.voiceEnabled());
        }
        if (request.theme() != null) {
            prefs.setTheme(request.theme());
        }

        UserPreferences saved = preferencesRepository.save(prefs);
        return toPreferencesView(saved);
    }

    private UserPreferences defaultPreferences(UUID profileId) {
        UserPreferences prefs = new UserPreferences();
        prefs.setProfileId(profileId);
        prefs.setPreferredLanguage("en");
        prefs.setEasyMode(false);
        prefs.setVoiceEnabled(false);
        prefs.setTheme("SYSTEM");
        return prefs;
    }

    private ProfileView toProfileView(UserProfile p, String ageCategory) {
        return new ProfileView(
            p.getId(),
            p.getFullName(),
            p.getDateOfBirth(),
            p.getSex(),
            p.getHeightCm(),
            p.getWeightKg(),
            p.getActivityLevel(),
            p.getTimezone(),
            ageCategory
        );
    }

    private PreferencesView toPreferencesView(UserPreferences p) {
        return new PreferencesView(
            p.getPreferredLanguage(),
            p.isEasyMode(),
            p.isVoiceEnabled(),
            p.getTheme()
        );
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
