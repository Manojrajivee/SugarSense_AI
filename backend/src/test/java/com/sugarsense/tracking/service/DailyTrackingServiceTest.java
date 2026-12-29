package com.sugarsense.tracking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.sugarsense.food.entity.FoodProduct;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.service.GuidelineEngine;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatedNutritionResult;
import com.sugarsense.nutrition.service.SugarCalculationEngine;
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
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class DailyTrackingServiceTest {

    private FoodLogRepository logRepo;
    private DailySummaryRepository summaryRepo;
    private FoodProductRepository productRepo;
    private UserProfileRepository profileRepo;
    private SugarCalculationEngine calcEngine;
    private GuidelineEngine guidelineEngine;
    private DailyTrackingService service;

    private UUID userId;
    private UserProfile profile;

    @BeforeEach
    void setUp() {
        logRepo = mock(FoodLogRepository.class);
        summaryRepo = mock(DailySummaryRepository.class);
        productRepo = mock(FoodProductRepository.class);
        profileRepo = mock(UserProfileRepository.class);
        calcEngine = mock(SugarCalculationEngine.class);
        guidelineEngine = mock(GuidelineEngine.class);

        userId = UUID.randomUUID();
        profile = new UserProfile();
        profile.setId(UUID.randomUUID());
        profile.setUserId(userId);
        profile.setTimezone("Asia/Kolkata");

        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.of(profile));
        when(summaryRepo.save(any(DailySummary.class))).thenAnswer(inv -> inv.getArgument(0));
        when(logRepo.save(any(FoodLog.class))).thenAnswer(inv -> {
            FoodLog l = inv.getArgument(0);
            if (l.getId() == null) l.setId(UUID.randomUUID());
            return l;
        });

        service = new DailyTrackingService(
            logRepo, summaryRepo, productRepo, profileRepo,
            new AgeCategoryService(), calcEngine, guidelineEngine
        );
    }

    @Test
    void idempotentRetryWithSameClientLogIdDoesNotDuplicate() {
        UUID clientLogId = UUID.randomUUID();
        UUID productId = UUID.randomUUID();
        FoodLog existing = new FoodLog();
        existing.setId(UUID.randomUUID());
        existing.setClientLogId(clientLogId);
        existing.setProfileId(profile.getId());
        existing.setProductId(productId);
        existing.setConsumedQuantity(new BigDecimal("30"));
        existing.setQuantityUnit("g");
        existing.setConsumedAt(Instant.now());
        existing.setLocalDate(LocalDate.of(2026, 12, 28));
        existing.setTimezone("Asia/Kolkata");

        when(logRepo.findByClientLogId(clientLogId)).thenReturn(Optional.of(existing));
        when(productRepo.findById(productId)).thenReturn(Optional.empty());

        FoodLogView res = service.logFood(userId, new LogFoodRequest(clientLogId, productId, new BigDecimal("30"), null, null, "SNACK"));
        assertEquals(existing.getId(), res.id());
        verify(logRepo, never()).save(any(FoodLog.class));
    }

    @Test
    void groupsLateNightUtcTimestampIntoCorrectIndiaLocalDate() {
        // Critical Test #9: 2026-12-28T20:00:00Z == 2026-12-29T01:30:00+05:30 (next day in IST!)
        UUID productId = UUID.randomUUID();
        Instant utcLateNight = Instant.parse("2026-12-28T20:00:00Z");

        when(calcEngine.calculateForUser(any(), any())).thenReturn(new CalculatedNutritionResult(
            productId, UUID.randomUUID(), new BigDecimal("50.000"), "g",
            new BigDecimal("120"), new BigDecimal("10.000"), null, null,
            new BigDecimal("2"), new BigDecimal("20"), new BigDecimal("3"),
            true, null, new BigDecimal("50.000"), "WHO", "2015",
            "OPEN_FOOD_FACTS", "TRUSTED_DB", false
        ));
        when(guidelineEngine.resolveForUser(userId, null)).thenReturn(new ResolvedGuidelineReference(
            "RESOLVED", "WHO", "WHO_FREE_SUGARS", "2015", "ADULT", "FREE_SUGAR",
            "STRONG", new BigDecimal("10"), new BigDecimal("2000"), "ref", new BigDecimal("50"), UUID.randomUUID()
        ));
        when(logRepo.findByProfileIdAndLocalDateOrderByConsumedAtDesc(profile.getId(), LocalDate.of(2026, 12, 29)))
            .thenReturn(List.of());
        when(summaryRepo.findByProfileIdAndLocalDate(profile.getId(), LocalDate.of(2026, 12, 29)))
            .thenReturn(Optional.empty());
        FoodProduct prod = new FoodProduct();
        prod.setProductName("Night Snack");
        when(productRepo.findById(productId)).thenReturn(Optional.of(prod));

        FoodLogView res = service.logFood(
            userId,
            new LogFoodRequest(UUID.randomUUID(), productId, new BigDecimal("50"), null, utcLateNight, "SNACK")
        );

        assertEquals(LocalDate.of(2026, 12, 29), res.localDate());
        assertEquals("Asia/Kolkata", res.timezone());
        assertTrue(res.hasUnknownSugar());

        ArgumentCaptor<DailySummary> captor = ArgumentCaptor.forClass(DailySummary.class);
        verify(summaryRepo).save(captor.capture());
        assertEquals(LocalDate.of(2026, 12, 29), captor.getValue().getLocalDate());
    }
}
