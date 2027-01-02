package com.sugarsense.food.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sugarsense.food.entity.FoodProduct;
import com.sugarsense.food.entity.NutritionFact;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.food.repository.NutritionFactRepository;
import com.sugarsense.food.service.BiscuitPortionEstimator.PortionCalculationRequest;
import com.sugarsense.food.service.BiscuitPortionEstimator.PortionCalculationResponse;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.service.GuidelineEngine;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class BiscuitPortionEstimatorTest {

    private FoodProductRepository productRepo;
    private NutritionFactRepository nutritionRepo;
    private GuidelineEngine guidelineEngine;
    private BiscuitPortionEstimator estimator;

    @BeforeEach
    void setUp() {
        productRepo = mock(FoodProductRepository.class);
        nutritionRepo = mock(NutritionFactRepository.class);
        UserProfileRepository profileRepo = mock(UserProfileRepository.class);
        DailySummaryRepository summaryRepo = mock(DailySummaryRepository.class);
        guidelineEngine = mock(GuidelineEngine.class);
        AgeCategoryService ageCategoryService = new AgeCategoryService();

        when(profileRepo.findByUserIdAndPrimaryTrue(org.mockito.ArgumentMatchers.any())).thenReturn(Optional.empty());
        when(guidelineEngine.resolveForUser(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
            .thenReturn(new ResolvedGuidelineReference(
                "RESOLVED", "WHO", "WHO_FREE_SUGARS", "2015", "ADULT", "FREE_SUGAR",
                "STRONG", new BigDecimal("10"), new BigDecimal("2000"),
                "Standard 2000 kcal reference.", new BigDecimal("50.000"), null
            ));

        estimator = new BiscuitPortionEstimator(
            productRepo, nutritionRepo, profileRepo, summaryRepo, guidelineEngine, ageCategoryService
        );
    }

    private FoodProduct sampleBiscuit(UUID id) {
        FoodProduct p = new FoodProduct();
        p.setId(id);
        p.setProductName("Classic Cream Biscuit");
        p.setCategory("Biscuits");
        return p;
    }

    private NutritionFact sampleNutrition(UUID productId) {
        NutritionFact nf = new NutritionFact();
        nf.setProductId(productId);
        nf.setBasisQuantity(new BigDecimal("100.000"));
        nf.setBasisUnit("g");
        nf.setServingSize(new BigDecimal("30.000"));
        nf.setServingUnit("g");
        nf.setEnergyKcal(new BigDecimal("500.000"));
        nf.setTotalSugarG(new BigDecimal("30.000"));
        nf.setAddedSugarG(null);
        nf.setFreeSugarG(null);
        nf.setCarbohydratesG(new BigDecimal("65.000"));
        nf.setProteinG(new BigDecimal("6.000"));
        nf.setFatG(new BigDecimal("22.000"));
        return nf;
    }

    @Test
    void unknownPieceWeightReturnsRequiredWithoutInventingWeight() {
        UUID id = UUID.randomUUID();
        when(productRepo.findById(id)).thenReturn(Optional.of(sampleBiscuit(id)));
        when(nutritionRepo.findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(id))
            .thenReturn(Optional.of(sampleNutrition(id)));

        PortionCalculationResponse res = estimator.calculate(UUID.randomUUID(), id, new PortionCalculationRequest(2, null, null, null, BigDecimal.ONE));
        assertEquals("PIECE_WEIGHT_REQUIRED", res.status());
        assertEquals("CREAM_BISCUIT", res.categoryType());
        assertNull(res.pieceWeightG());
        assertNull(res.perBiscuit());
        assertNotNull(res.perServing());
        assertEquals(0, new BigDecimal("9.000").compareTo(res.perServing().totalSugarG()));
        assertNull(res.perServing().addedSugarG());
        assertNull(res.perServing().freeSugarG());
        assertFalse(res.autoLogged());
    }

    @Test
    void netWeightAndPieceCountEstimatesWeightAndCalculatesExactBigDecimalPortion() {
        UUID id = UUID.randomUUID();
        FoodProduct p = sampleBiscuit(id);
        p.setNetWeightG(new BigDecimal("120.000"));
        p.setPieceCount(12);
        when(productRepo.findById(id)).thenReturn(Optional.of(p));
        when(nutritionRepo.findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(id))
            .thenReturn(Optional.of(sampleNutrition(id)));

        PortionCalculationResponse res = estimator.calculate(UUID.randomUUID(), id, new PortionCalculationRequest(3, null, null, null, BigDecimal.ONE));
        assertEquals("CALCULATED", res.status());
        assertTrue(res.pieceWeightEstimated());
        assertEquals(0, new BigDecimal("10.000").compareTo(res.pieceWeightG()));
        assertEquals(0, new BigDecimal("50.00").compareTo(res.perBiscuit().energyKcal()));
        assertEquals(0, new BigDecimal("3.000").compareTo(res.perBiscuit().totalSugarG()));
        assertEquals(0, new BigDecimal("150.00").compareTo(res.forSelectedQuantity().energyKcal()));
        assertEquals(0, new BigDecimal("9.000").compareTo(res.forSelectedQuantity().totalSugarG()));
        assertNull(res.dailyContext().remainingAfterSelectionFreeSugarG());
        assertFalse(res.autoLogged());
    }

    @Test
    void halfServingAndWholePackAnalysisPreserveApproximateServingCountAndPrintedRda() {
        UUID id = UUID.randomUUID();
        FoodProduct p = sampleBiscuit(id);
        p.setNetWeightG(new BigDecimal("50.000")); // 50 / 16.6 ~= 3.0 servings (approximate)
        NutritionFact nf = sampleNutrition(id);
        nf.setServingSize(new BigDecimal("16.600"));
        nf.setAddedSugarG(new BigDecimal("20.000"));
        nf.setTransFatG(new BigDecimal("0.000"));
        nf.setPrintedAddedSugarRdaPct(new BigDecimal("15.00"));
        when(productRepo.findById(id)).thenReturn(Optional.of(p));
        when(nutritionRepo.findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(id))
            .thenReturn(Optional.of(nf));

        // Half serving (0.5 * 16.6 = 8.3 g)
        PortionCalculationResponse half = estimator.calculate(
            UUID.randomUUID(), id, new PortionCalculationRequest(1, null, null, null, new BigDecimal("0.5"))
        );
        assertEquals(0, new BigDecimal("8.30").compareTo(half.forSelectedServings().weightG()));
        assertEquals(0, new BigDecimal("7.50").compareTo(half.forSelectedServings().printedAddedSugarRdaPct()));
        assertTrue(half.servingsApproximate());
        assertEquals(0, new BigDecimal("3.0").compareTo(half.servingsPerPackage()));
        assertNotNull(half.wholePack());
        assertEquals(0, new BigDecimal("50.00").compareTo(half.wholePack().weightG()));
        assertEquals(0, new BigDecimal("15.000").compareTo(half.wholePack().totalSugarG()));
        assertEquals(0, new BigDecimal("10.000").compareTo(half.wholePack().addedSugarG()));
        assertTrue(half.explanation().stream().anyMatch(s -> s.contains("approximately 3")));
        assertTrue(half.explanation().stream().anyMatch(s -> s.contains("15%")));
    }

    @Test
    void childProfileDoesNotAssumeAdult2000KcalReference() {
        UUID id = UUID.randomUUID();
        when(productRepo.findById(id)).thenReturn(Optional.of(sampleBiscuit(id)));
        when(nutritionRepo.findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(id))
            .thenReturn(Optional.of(sampleNutrition(id)));
        when(guidelineEngine.resolveForUser(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.any()))
            .thenReturn(new ResolvedGuidelineReference(
                "ENERGY_BASIS_REQUIRED", "WHO", "WHO_FREE_SUGARS", "2015", "CHILD", "FREE_SUGAR",
                "STRONG", new BigDecimal("10"), null,
                "Child guideline requires an explicit validated energy intake (kcal) basis.", null, null
            ));

        PortionCalculationResponse res = estimator.calculate(
            UUID.randomUUID(), id, new PortionCalculationRequest(1, new BigDecimal("10"), null, null, BigDecimal.ONE)
        );
        assertEquals("ENERGY_BASIS_REQUIRED", res.dailyContext().guidelineStatus());
        assertEquals("CHILD", res.dailyContext().ageCategory());
        assertNull(res.dailyContext().guidelineMaxFreeSugarG());
    }
}
