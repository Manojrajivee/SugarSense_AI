package com.sugarsense.tracking.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.food.entity.FoodProduct;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.service.GuidelineEngine;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatePortionRequest;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatedNutritionResult;
import com.sugarsense.nutrition.service.SugarCalculationEngine;
import com.sugarsense.tracking.dto.TrackingDtos.DailySummaryView;
import com.sugarsense.tracking.dto.TrackingDtos.FoodLogView;
import com.sugarsense.tracking.dto.TrackingDtos.LogFoodRequest;
import com.sugarsense.tracking.entity.DailySummary;
import com.sugarsense.tracking.entity.FoodLog;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.tracking.repository.FoodLogRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DailyTrackingService {

    private final FoodLogRepository logRepository;
    private final DailySummaryRepository summaryRepository;
    private final FoodProductRepository productRepository;
    private final UserProfileRepository profileRepository;
    private final AgeCategoryService ageCategoryService;
    private final SugarCalculationEngine calculationEngine;
    private final GuidelineEngine guidelineEngine;

    public DailyTrackingService(
        FoodLogRepository logRepository,
        DailySummaryRepository summaryRepository,
        FoodProductRepository productRepository,
        UserProfileRepository profileRepository,
        AgeCategoryService ageCategoryService,
        SugarCalculationEngine calculationEngine,
        GuidelineEngine guidelineEngine
    ) {
        this.logRepository = logRepository;
        this.summaryRepository = summaryRepository;
        this.productRepository = productRepository;
        this.profileRepository = profileRepository;
        this.ageCategoryService = ageCategoryService;
        this.calculationEngine = calculationEngine;
        this.guidelineEngine = guidelineEngine;
    }

    @Transactional
    public FoodLogView logFood(UUID userId, LogFoodRequest request) {
        UserProfile profile = requirePrimaryProfile(userId);

        // Idempotency: offline mobile/web retries with the same clientLogId never duplicate rows.
        if (request.clientLogId() != null) {
            var existing = logRepository.findByClientLogId(request.clientLogId());
            if (existing.isPresent()) {
                FoodLog existingLog = existing.get();
                if (!existingLog.getProfileId().equals(profile.getId())) {
                    throw new ApiException(HttpStatus.CONFLICT, "CLIENT_LOG_ID_CONFLICT", "Duplicate log identifier.");
                }
                return toView(existingLog);
            }
        }

        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        Instant consumedAt = request.consumedAt() != null ? request.consumedAt() : Instant.now();
        LocalDate localDate = consumedAt.atZone(zone).toLocalDate();

        CalculatedNutritionResult calc = calculationEngine.calculateForUser(
            userId,
            new CalculatePortionRequest(request.productId(), request.consumedQuantity(), request.servingCount(), null)
        );

        FoodLog log = new FoodLog();
        log.setClientLogId(request.clientLogId());
        log.setProfileId(profile.getId());
        log.setProductId(calc.productId());
        log.setNutritionFactId(calc.nutritionFactId());
        log.setConsumedQuantity(calc.consumedQuantity());
        log.setQuantityUnit(calc.quantityUnit());
        log.setConsumedAt(consumedAt);
        log.setLocalDate(localDate);
        log.setTimezone(zone.getId());
        log.setMealType(request.mealType() != null && !request.mealType().isBlank() ? request.mealType() : null);
        log.setEnergyKcal(calc.energyKcal());
        log.setProteinG(calc.proteinG());
        log.setCarbohydratesG(calc.carbohydratesG());
        log.setFatG(calc.fatG());
        log.setTotalSugarG(calc.totalSugarG());
        log.setAddedSugarG(calc.addedSugarG());
        log.setFreeSugarG(calc.freeSugarG());
        log.setHasUnknownSugar(calc.hasUnknownSugar());
        log.setDataSource(calc.dataSource());

        FoodLog saved = logRepository.save(log);
        recomputeDailySummary(userId, profile, localDate, zone.getId());
        return toView(saved);
    }

    @Transactional(readOnly = true)
    public List<FoodLogView> getLogsForDate(UUID userId, LocalDate requestedDate) {
        UserProfile profile = requirePrimaryProfile(userId);
        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        LocalDate date = requestedDate != null ? requestedDate : LocalDate.now(zone);
        return logRepository.findByProfileIdAndLocalDateOrderByConsumedAtDesc(profile.getId(), date)
            .stream()
            .map(this::toView)
            .toList();
    }

    @Transactional
    public void deleteLog(UUID userId, UUID logId) {
        UserProfile profile = requirePrimaryProfile(userId);
        FoodLog log = logRepository.findByIdAndProfileId(logId, profile.getId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "LOG_NOT_FOUND", "Food log not found."));
        LocalDate affectedDate = log.getLocalDate();
        String timezone = log.getTimezone();
        logRepository.delete(log);
        recomputeDailySummary(userId, profile, affectedDate, timezone);
    }

    @Transactional(readOnly = true)
    public DailySummaryView getSummaryForDate(UUID userId, LocalDate requestedDate) {
        UserProfile profile = requirePrimaryProfile(userId);
        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        LocalDate date = requestedDate != null ? requestedDate : LocalDate.now(zone);
        ResolvedGuidelineReference guideline = guidelineEngine.resolveForUser(userId, null);

        DailySummary summary = summaryRepository.findByProfileIdAndLocalDate(profile.getId(), date)
            .orElse(null);

        if (summary == null) {
            return new DailySummaryView(
                date,
                zone.getId(),
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                BigDecimal.ZERO,
                guideline.maxGrams(),
                0,
                0,
                guideline.sourceBody(),
                guideline.version()
            );
        }

        return new DailySummaryView(
            summary.getLocalDate(),
            summary.getTimezone(),
            summary.getTotalSugarG(),
            summary.getAddedSugarG(),
            summary.getFreeSugarG(),
            summary.getGuidelineMaxG() != null ? summary.getGuidelineMaxG() : guideline.maxGrams(),
            summary.getUnknownSugarItems(),
            summary.getLoggedItemsCount(),
            guideline.sourceBody(),
            guideline.version()
        );
    }

    public DailySummary recomputeDailySummary(UUID userId, UserProfile profile, LocalDate localDate, String timezone) {
        List<FoodLog> logs = logRepository.findByProfileIdAndLocalDateOrderByConsumedAtDesc(profile.getId(), localDate);
        ResolvedGuidelineReference guideline = guidelineEngine.resolveForUser(userId, null);

        BigDecimal totalSugar = BigDecimal.ZERO;
        BigDecimal addedSugar = BigDecimal.ZERO;
        BigDecimal freeSugar = BigDecimal.ZERO;
        int unknownItems = 0;

        for (FoodLog log : logs) {
            if (log.getTotalSugarG() != null) totalSugar = totalSugar.add(log.getTotalSugarG());
            if (log.getAddedSugarG() != null) addedSugar = addedSugar.add(log.getAddedSugarG());
            if (log.getFreeSugarG() != null) freeSugar = freeSugar.add(log.getFreeSugarG());
            if (log.isHasUnknownSugar()) unknownItems++;
        }

        DailySummary summary = summaryRepository.findByProfileIdAndLocalDate(profile.getId(), localDate)
            .orElseGet(() -> {
                DailySummary s = new DailySummary();
                s.setProfileId(profile.getId());
                s.setLocalDate(localDate);
                return s;
            });

        summary.setTimezone(timezone);
        summary.setGuidelineRuleId(guideline.ruleId());
        summary.setGuidelineMaxG(guideline.maxGrams());
        summary.setTotalSugarG(totalSugar);
        summary.setAddedSugarG(addedSugar);
        summary.setFreeSugarG(freeSugar);
        summary.setUnknownSugarItems(unknownItems);
        summary.setLoggedItemsCount(logs.size());
        return summaryRepository.save(summary);
    }

    private FoodLogView toView(FoodLog log) {
        String productName = log.getProductId() != null
            ? productRepository.findById(log.getProductId()).map(FoodProduct::getProductName).orElse("Food item")
            : "Food item";
        return new FoodLogView(
            log.getId(),
            log.getClientLogId(),
            log.getProductId(),
            productName,
            log.getConsumedQuantity(),
            log.getQuantityUnit(),
            log.getConsumedAt(),
            log.getLocalDate(),
            log.getTimezone(),
            log.getMealType(),
            log.getEnergyKcal(),
            log.getProteinG(),
            log.getCarbohydratesG(),
            log.getFatG(),
            log.getTotalSugarG(),
            log.getAddedSugarG(),
            log.getFreeSugarG(),
            log.isHasUnknownSugar(),
            log.getDataSource()
        );
    }

    private UserProfile requirePrimaryProfile(UUID userId) {
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "PROFILE_NOT_COMPLETED",
                "Complete profile onboarding before logging foods."
            ));
    }
}
