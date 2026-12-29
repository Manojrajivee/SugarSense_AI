package com.sugarsense.gym.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sugarsense.gym.entity.MacroTracking;
import com.sugarsense.gym.repository.GymProfileRepository;
import com.sugarsense.gym.repository.MacroTrackingRepository;
import com.sugarsense.tracking.entity.FoodLog;
import com.sugarsense.tracking.repository.FoodLogRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GymNutritionEngineTest {

    @Test
    void aggregatesAllSevenGymMetricsAccurately() {
        UUID userId = UUID.randomUUID();
        UUID profileId = UUID.randomUUID();
        LocalDate date = LocalDate.of(2026, 12, 29);

        UserProfile profile = new UserProfile();
        profile.setId(profileId);
        profile.setUserId(userId);
        profile.setTimezone("Asia/Kolkata");

        FoodLog log1 = new FoodLog();
        log1.setEnergyKcal(new BigDecimal("350"));
        log1.setProteinG(new BigDecimal("30"));
        log1.setCarbohydratesG(new BigDecimal("40"));
        log1.setFatG(new BigDecimal("8"));
        log1.setTotalSugarG(new BigDecimal("6"));
        log1.setAddedSugarG(new BigDecimal("2"));
        log1.setFreeSugarG(new BigDecimal("2"));

        FoodLog log2 = new FoodLog();
        log2.setEnergyKcal(new BigDecimal("200"));
        log2.setProteinG(new BigDecimal("10"));
        log2.setCarbohydratesG(new BigDecimal("25"));
        log2.setFatG(new BigDecimal("5"));
        log2.setTotalSugarG(new BigDecimal("8"));
        log2.setHasUnknownSugar(true);

        UserProfileRepository profileRepo = mock(UserProfileRepository.class);
        FoodLogRepository logRepo = mock(FoodLogRepository.class);
        MacroTrackingRepository macroRepo = mock(MacroTrackingRepository.class);

        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.of(profile));
        when(logRepo.findByProfileIdAndLocalDateOrderByConsumedAtDesc(profileId, date)).thenReturn(List.of(log1, log2));
        when(macroRepo.findByProfileIdAndLocalDate(profileId, date)).thenReturn(Optional.empty());
        when(macroRepo.save(any(MacroTracking.class))).thenAnswer(inv -> inv.getArgument(0));

        GymNutritionEngine engine = new GymNutritionEngine(
            mock(GymProfileRepository.class), macroRepo, logRepo, profileRepo, new AgeCategoryService()
        );

        var macros = engine.calculateAndSyncDailyMacros(userId, date);
        assertEquals(0, new BigDecimal("550").compareTo(macros.totalCalories()));
        assertEquals(0, new BigDecimal("40").compareTo(macros.proteinG()));
        assertEquals(0, new BigDecimal("65").compareTo(macros.carbohydratesG()));
        assertEquals(0, new BigDecimal("13").compareTo(macros.fatG()));
        assertEquals(0, new BigDecimal("14").compareTo(macros.totalSugarG()));
        assertEquals(0, new BigDecimal("2").compareTo(macros.addedSugarG()));
        assertEquals(0, new BigDecimal("2").compareTo(macros.freeSugarG()));
        assertEquals(1, macros.unknownMacroItems());
    }
}
