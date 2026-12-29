package com.sugarsense.nutrition.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import com.sugarsense.food.entity.NutritionFact;
import com.sugarsense.food.repository.NutritionFactRepository;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.service.GuidelineEngine;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatedNutritionResult;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SugarCalculationEngineTest {

    private final SugarCalculationEngine engine = new SugarCalculationEngine(
        mock(NutritionFactRepository.class),
        mock(GuidelineEngine.class)
    );

    @Test
    void scalesMultiServingProductAccuratelyWithBigDecimal() {
        // Critical Test #5: multi-serving scaling must be exact.
        NutritionFact nf = new NutritionFact();
        nf.setId(UUID.randomUUID());
        nf.setProductId(UUID.randomUUID());
        nf.setBasisQuantity(new BigDecimal("100.000"));
        nf.setBasisUnit("g");
        nf.setEnergyKcal(new BigDecimal("460.000"));
        nf.setTotalSugarG(new BigDecimal("24.000"));
        nf.setAddedSugarG(new BigDecimal("18.000"));
        nf.setFreeSugarG(null);
        nf.setProteinG(new BigDecimal("6.000"));
        nf.setCarbohydratesG(new BigDecimal("68.000"));
        nf.setFatG(new BigDecimal("18.000"));
        nf.setDataSource("OPEN_FOOD_FACTS");
        nf.setVerificationStatus("TRUSTED_DB");

        ResolvedGuidelineReference adultRef = new ResolvedGuidelineReference(
            "RESOLVED", "WHO", "WHO_FREE_SUGARS", "2015", "ADULT", "FREE_SUGAR",
            "STRONG", new BigDecimal("10.00"), new BigDecimal("2000"),
            "Standard 2000 kcal", new BigDecimal("50.000"), UUID.randomUUID()
        );

        // 2.5 servings of 30g = 75g consumed
        CalculatedNutritionResult res = engine.calculate(nf, new BigDecimal("75"), adultRef);

        assertFalse(res.autoLogged());
        assertFalse(res.hasUnknownSugar());
        assertEquals(0, new BigDecimal("345.000").compareTo(res.energyKcal()));
        assertEquals(0, new BigDecimal("18.000").compareTo(res.totalSugarG()));
        assertEquals(0, new BigDecimal("13.500").compareTo(res.addedSugarG()));
        assertNull(res.freeSugarG());
        // 13.5g of 50g = 27.00%
        assertEquals(0, new BigDecimal("27.00").compareTo(res.freeSugarPercentOfGuideline()));
    }

    @Test
    void keepsMissingAddedAndFreeSugarNullAndSkipsPercent() {
        // Critical Test #4: missing added/free sugar stays null, never 0.
        NutritionFact nf = new NutritionFact();
        nf.setId(UUID.randomUUID());
        nf.setProductId(UUID.randomUUID());
        nf.setBasisQuantity(new BigDecimal("100.000"));
        nf.setBasisUnit("ml");
        nf.setTotalSugarG(new BigDecimal("10.000"));
        nf.setAddedSugarG(null);
        nf.setFreeSugarG(null);
        nf.setDataSource("OPEN_FOOD_FACTS");
        nf.setVerificationStatus("TRUSTED_DB");

        ResolvedGuidelineReference ref = new ResolvedGuidelineReference(
            "RESOLVED", "WHO", "WHO_FREE_SUGARS", "2015", "ADULT", "FREE_SUGAR",
            "STRONG", new BigDecimal("10.00"), new BigDecimal("2000"),
            "Standard", new BigDecimal("50.000"), UUID.randomUUID()
        );

        CalculatedNutritionResult res = engine.calculate(nf, new BigDecimal("250"), ref);
        assertEquals(0, new BigDecimal("25.000").compareTo(res.totalSugarG()));
        assertNull(res.addedSugarG());
        assertNull(res.freeSugarG());
        assertTrue(res.hasUnknownSugar());
        assertNull(res.freeSugarPercentOfGuideline());
    }
}
