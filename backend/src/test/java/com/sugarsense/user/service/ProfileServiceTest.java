package com.sugarsense.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sugarsense.user.dto.ProfileDtos.MeProfileResponse;
import com.sugarsense.user.dto.ProfileDtos.PreferencesView;
import com.sugarsense.user.dto.ProfileDtos.UpdatePreferencesRequest;
import com.sugarsense.user.dto.ProfileDtos.UpsertProfileRequest;
import com.sugarsense.user.entity.UserPreferences;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserPreferencesRepository;
import com.sugarsense.user.repository.UserProfileRepository;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class ProfileServiceTest {

    private UserProfileRepository profileRepo;
    private UserPreferencesRepository prefsRepo;
    private ProfileService service;

    @BeforeEach
    void setUp() {
        profileRepo = mock(UserProfileRepository.class);
        prefsRepo = mock(UserPreferencesRepository.class);

        when(profileRepo.save(any(UserProfile.class))).thenAnswer(inv -> {
            UserProfile p = inv.getArgument(0);
            if (p.getId() == null) {
                p.setId(UUID.randomUUID());
            }
            return p;
        });
        when(prefsRepo.save(any(UserPreferences.class))).thenAnswer(inv -> inv.getArgument(0));

        service = new ProfileService(profileRepo, prefsRepo, new AgeCategoryService());
    }

    @Test
    void returnsIncompleteResponseWhenNoProfileExists() {
        UUID userId = UUID.randomUUID();
        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.empty());

        MeProfileResponse res = service.getMyProfile(userId);
        assertFalse(res.profileCompleted());
        assertEquals("UNKNOWN", res.ageCategory());
        assertNotNull(res.localDateToday());
    }

    @Test
    void upsertsProfileWithTimezoneAndAgeCategory() {
        UUID userId = UUID.randomUUID();
        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.empty());
        when(prefsRepo.findById(any(UUID.class))).thenReturn(Optional.empty());

        UpsertProfileRequest req = new UpsertProfileRequest(
            "Ananya",
            LocalDate.of(2018, 5, 1),
            "FEMALE",
            null,
            null,
            "MODERATE",
            "Asia/Kolkata"
        );

        MeProfileResponse res = service.upsertMyProfile(userId, req);
        assertTrue(res.profileCompleted());
        assertEquals("CHILD", res.ageCategory());
        assertEquals("Asia/Kolkata", res.profile().timezone());
        assertEquals("en", res.preferences().preferredLanguage());
    }

    @Test
    void changingLanguagePreservesOtherPreferences() {
        // Critical Test #7: switching language never wipes existing accessibility settings.
        UUID userId = UUID.randomUUID();
        UUID profileId = UUID.randomUUID();
        UserProfile profile = new UserProfile();
        profile.setId(profileId);
        profile.setUserId(userId);

        UserPreferences existing = new UserPreferences();
        existing.setProfileId(profileId);
        existing.setPreferredLanguage("en");
        existing.setEasyMode(true);
        existing.setVoiceEnabled(true);
        existing.setTheme("DARK");

        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.of(profile));
        when(prefsRepo.findById(profileId)).thenReturn(Optional.of(existing));

        PreferencesView updated = service.updateMyPreferences(
            userId,
            new UpdatePreferencesRequest("ta", null, null, null)
        );

        assertEquals("ta", updated.preferredLanguage());
        assertTrue(updated.easyMode());
        assertTrue(updated.voiceEnabled());
        assertEquals("DARK", updated.theme());
    }
}
