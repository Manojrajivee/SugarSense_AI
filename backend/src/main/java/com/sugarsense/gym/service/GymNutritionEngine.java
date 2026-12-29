package com.sugarsense.gym.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.gym.entity.GymProfile;
import com.sugarsense.gym.entity.MacroTracking;
import com.sugarsense.gym.repository.GymProfileRepository;
import com.sugarsense.gym.repository.MacroTrackingRepository;
import com.sugarsense.tracking.entity.FoodLog;
import com.sugarsense.tracking.repository.FoodLogRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Independent Gym Nutrition Engine.
 * Tracks all 7 core fitness metrics deterministically from logged snapshots:
 * calories, protein, carbohydrates, fat, total sugar, added sugar, free sugar.
 */
@Service
public class GymNutritionEngine {

    private final GymProfileRepository gymProfileRepository;
    private final MacroTrackingRepository macroTrackingRepository;
    private final FoodLogRepository foodLogRepository;
    private final UserProfileRepository profileRepository;
    private final AgeCategoryService ageCategoryService;

    public GymNutritionEngine(
        GymProfileRepository gymProfileRepository,
        MacroTrackingRepository macroTrackingRepository,
        FoodLogRepository foodLogRepository,
        UserProfileRepository profileRepository,
        AgeCategoryService ageCategoryService
    ) {
        this.gymProfileRepository = gymProfileRepository;
        this.macroTrackingRepository = macroTrackingRepository;
        this.foodLogRepository = foodLogRepository;
        this.profileRepository = profileRepository;
        this.ageCategoryService = ageCategoryService;
    }

    @Transactional(readOnly = true)
    public GymProfileView getGymProfile(UUID userId) {
        UserProfile profile = requirePrimaryProfile(userId);
        GymProfile gp = gymProfileRepository.findById(profile.getId()).orElse(null);
        if (gp == null) {
            return new GymProfileView(profile.getId(), "MAINTENANCE", null, null, null, null, null, false);
        }
        return toView(gp);
    }

    @Transactional
    public GymProfileView upsertGymProfile(UUID userId, UpsertGymProfileRequest req) {
        UserProfile profile = requirePrimaryProfile(userId);
        GymProfile gp = gymProfileRepository.findById(profile.getId()).orElseGet(() -> {
            GymProfile created = new GymProfile();
            created.setProfileId(profile.getId());
            return created;
        });

        gp.setFitnessGoal(req.fitnessGoal() != null && !req.fitnessGoal().isBlank() ? req.fitnessGoal() : "MAINTENANCE");
        gp.setTargetCalories(req.targetCalories());
        gp.setTargetProteinG(req.targetProteinG());
        gp.setTargetCarbsG(req.targetCarbsG());
        gp.setTargetFatG(req.targetFatG());
        gp.setTargetSugarG(req.targetSugarG());
        gp.setEnabled(req.enabled() == null || req.enabled());
        return toView(gymProfileRepository.save(gp));
    }

    @Transactional
    public MacroSummaryView calculateAndSyncDailyMacros(UUID userId, LocalDate requestedDate) {
        UserProfile profile = requirePrimaryProfile(userId);
        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        LocalDate date = requestedDate != null ? requestedDate : LocalDate.now(zone);

        List<FoodLog> logs = foodLogRepository.findByProfileIdAndLocalDateOrderByConsumedAtDesc(profile.getId(), date);

        BigDecimal calories = BigDecimal.ZERO;
        BigDecimal protein = BigDecimal.ZERO;
        BigDecimal carbs = BigDecimal.ZERO;
        BigDecimal fat = BigDecimal.ZERO;
        BigDecimal totalSugar = BigDecimal.ZERO;
        BigDecimal addedSugar = BigDecimal.ZERO;
        BigDecimal freeSugar = BigDecimal.ZERO;
        int unknownMacroItems = 0;

        for (FoodLog log : logs) {
            if (log.getEnergyKcal() != null) calories = calories.add(log.getEnergyKcal());
            if (log.getProteinG() != null) protein = protein.add(log.getProteinG());
            if (log.getCarbohydratesG() != null) carbs = carbs.add(log.getCarbohydratesG());
            if (log.getFatG() != null) fat = fat.add(log.getFatG());
            if (log.getTotalSugarG() != null) totalSugar = totalSugar.add(log.getTotalSugarG());
            if (log.getAddedSugarG() != null) addedSugar = addedSugar.add(log.getAddedSugarG());
            if (log.getFreeSugarG() != null) freeSugar = freeSugar.add(log.getFreeSugarG());

            if (log.getEnergyKcal() == null || log.getProteinG() == null
                || log.getCarbohydratesG() == null || log.getFatG() == null
                || log.isHasUnknownSugar()) {
                unknownMacroItems++;
            }
        }

        MacroTracking row = macroTrackingRepository.findByProfileIdAndLocalDate(profile.getId(), date)
            .orElseGet(() -> {
                MacroTracking m = new MacroTracking();
                m.setProfileId(profile.getId());
                m.setLocalDate(date);
                return m;
            });

        row.setTimezone(zone.getId());
        row.setTotalCalories(calories);
        row.setProteinG(protein);
        row.setCarbohydratesG(carbs);
        row.setFatG(fat);
        row.setTotalSugarG(totalSugar);
        row.setAddedSugarG(addedSugar);
        row.setFreeSugarG(freeSugar);
        row.setUnknownMacroItems(unknownMacroItems);
        macroTrackingRepository.save(row);

        return new MacroSummaryView(
            date, zone.getId(), calories, protein, carbs, fat,
            totalSugar, addedSugar, freeSugar, unknownMacroItems, logs.size()
        );
    }

    private GymProfileView toView(GymProfile gp) {
        return new GymProfileView(
            gp.getProfileId(), gp.getFitnessGoal(),
            gp.getTargetCalories(), gp.getTargetProteinG(), gp.getTargetCarbsG(),
            gp.getTargetFatG(), gp.getTargetSugarG(), gp.isEnabled()
        );
    }

    private UserProfile requirePrimaryProfile(UUID userId) {
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST, "PROFILE_NOT_COMPLETED", "Complete profile onboarding before using Gym Mode."
            ));
    }

    public record UpsertGymProfileRequest(
        @Pattern(regexp = "^(FAT_LOSS|MAINTENANCE|MUSCLE_GAIN|ENDURANCE)?$") String fitnessGoal,
        @DecimalMin("0.0") BigDecimal targetCalories,
        @DecimalMin("0.0") BigDecimal targetProteinG,
        @DecimalMin("0.0") BigDecimal targetCarbsG,
        @DecimalMin("0.0") BigDecimal targetFatG,
        @DecimalMin("0.0") BigDecimal targetSugarG,
        Boolean enabled
    ) {}

    public record GymProfileView(
        UUID profileId, String fitnessGoal,
        BigDecimal targetCalories, BigDecimal targetProteinG, BigDecimal targetCarbsG,
        BigDecimal targetFatG, BigDecimal targetSugarG, boolean enabled
    ) {}

    public record MacroSummaryView(
        LocalDate localDate, String timezone,
        BigDecimal totalCalories, BigDecimal proteinG, BigDecimal carbohydratesG, BigDecimal fatG,
        BigDecimal totalSugarG, BigDecimal addedSugarG, BigDecimal freeSugarG,
        int unknownMacroItems, int loggedItemsCount
    ) {}
}
