package com.sugarsense.nutrition.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.util.UUID;

public final class NutritionDtos {
    private NutritionDtos() {}

    public record CalculatePortionRequest(
        @NotNull UUID productId,
        @DecimalMin(value = "0.001", message = "Consumed quantity must be positive")
        BigDecimal consumedQuantity,
        @DecimalMin(value = "0.001", message = "Serving count must be positive")
        BigDecimal servingCount,
        @DecimalMin(value = "1.0", message = "Energy kcal must be positive")
        BigDecimal energyKcalOverride
    ) {}

    public record CalculatedNutritionResult(
        UUID productId,
        UUID nutritionFactId,
        BigDecimal consumedQuantity,
        String quantityUnit,
        BigDecimal energyKcal,
        BigDecimal totalSugarG,
        BigDecimal addedSugarG,
        BigDecimal freeSugarG,
        BigDecimal proteinG,
        BigDecimal carbohydratesG,
        BigDecimal fatG,
        boolean hasUnknownSugar,
        BigDecimal freeSugarPercentOfGuideline,
        BigDecimal guidelineMaxGrams,
        String guidelineSource,
        String guidelineVersion,
        String dataSource,
        String verificationStatus,
        boolean autoLogged
    ) {}
}
