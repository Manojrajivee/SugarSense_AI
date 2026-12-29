package com.sugarsense.nutrition.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.food.entity.NutritionFact;
import com.sugarsense.food.repository.NutritionFactRepository;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.service.GuidelineEngine;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatePortionRequest;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatedNutritionResult;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deterministic BigDecimal Sugar & Portion Calculation Engine.
 * - Multi-serving scaling uses exact BigDecimal ratios (Critical Test #5).
 * - Missing nutrient values stay NULL / Unknown (Critical Test #4).
 */
@Service
public class SugarCalculationEngine {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");

    private final NutritionFactRepository nutritionRepository;
    private final GuidelineEngine guidelineEngine;

    public SugarCalculationEngine(
        NutritionFactRepository nutritionRepository,
        GuidelineEngine guidelineEngine
    ) {
        this.nutritionRepository = nutritionRepository;
        this.guidelineEngine = guidelineEngine;
    }

    @Transactional(readOnly = true)
    public CalculatedNutritionResult calculateForUser(UUID userId, CalculatePortionRequest request) {
        NutritionFact nf = nutritionRepository
            .findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(request.productId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "NUTRITION_NOT_FOUND",
                "No active nutrition facts found for this product."
            ));

        BigDecimal consumedQty = resolveConsumedQuantity(nf, request.consumedQuantity(), request.servingCount());
        ResolvedGuidelineReference guideline = guidelineEngine.resolveForUser(userId, request.energyKcalOverride());

        return calculate(nf, consumedQty, guideline);
    }

    public CalculatedNutritionResult calculate(
        NutritionFact nf,
        BigDecimal consumedQuantity,
        ResolvedGuidelineReference guideline
    ) {
        if (nf.getBasisQuantity() == null || nf.getBasisQuantity().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_BASIS", "Basis quantity must be positive.");
        }
        if (consumedQuantity == null || consumedQuantity.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_QUANTITY", "Consumed quantity must be positive.");
        }

        BigDecimal ratio = consumedQuantity.divide(nf.getBasisQuantity(), 8, RoundingMode.HALF_UP);

        BigDecimal energy = scale(nf.getEnergyKcal(), ratio);
        BigDecimal totalSugar = scale(nf.getTotalSugarG(), ratio);
        BigDecimal addedSugar = scale(nf.getAddedSugarG(), ratio);
        BigDecimal freeSugar = scale(nf.getFreeSugarG(), ratio);
        BigDecimal protein = scale(nf.getProteinG(), ratio);
        BigDecimal carbs = scale(nf.getCarbohydratesG(), ratio);
        BigDecimal fat = scale(nf.getFatG(), ratio);

        boolean hasUnknownSugar = addedSugar == null && freeSugar == null;
        BigDecimal sugarForGuideline = freeSugar != null ? freeSugar : addedSugar;
        BigDecimal maxGrams = guideline != null ? guideline.maxGrams() : null;
        BigDecimal percentOfGuideline = null;

        if (sugarForGuideline != null && maxGrams != null && maxGrams.compareTo(BigDecimal.ZERO) > 0) {
            percentOfGuideline = sugarForGuideline
                .multiply(ONE_HUNDRED)
                .divide(maxGrams, 2, RoundingMode.HALF_UP);
        }

        return new CalculatedNutritionResult(
            nf.getProductId(),
            nf.getId(),
            consumedQuantity.setScale(3, RoundingMode.HALF_UP),
            nf.getBasisUnit(),
            energy,
            totalSugar,
            addedSugar,
            freeSugar,
            protein,
            carbs,
            fat,
            hasUnknownSugar,
            percentOfGuideline,
            maxGrams,
            guideline != null ? guideline.sourceBody() : null,
            guideline != null ? guideline.version() : null,
            nf.getDataSource(),
            nf.getVerificationStatus(),
            false
        );
    }

    private BigDecimal resolveConsumedQuantity(
        NutritionFact nf,
        BigDecimal explicitQuantity,
        BigDecimal servingCount
    ) {
        if (explicitQuantity != null) {
            return explicitQuantity;
        }
        if (servingCount != null) {
            if (nf.getServingSize() == null || nf.getServingSize().compareTo(BigDecimal.ZERO) <= 0) {
                throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "SERVING_SIZE_UNKNOWN",
                    "Product serving size is unknown. Enter an exact quantity in " + nf.getBasisUnit() + "."
                );
            }
            return nf.getServingSize().multiply(servingCount);
        }
        return nf.getServingSize() != null ? nf.getServingSize() : nf.getBasisQuantity();
    }

    private BigDecimal scale(BigDecimal perBasis, BigDecimal ratio) {
        if (perBasis == null) {
            return null; // Never default missing nutrition values to 0.
        }
        return perBasis.multiply(ratio).setScale(3, RoundingMode.HALF_UP);
    }
}
