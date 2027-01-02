package com.sugarsense.integration.openfoodfacts;

import java.math.BigDecimal;
import java.time.Instant;

public record OpenFoodFactsLookupResult(
    Status status,
    OpenFoodFactsProduct product
) {
    public enum Status {
        FOUND,
        NOT_FOUND,
        EXTERNAL_ERROR
    }

    public record OpenFoodFactsProduct(
        String barcode,
        String productName,
        String brand,
        String category,
        String countryCode,
        String imageUrl,
        String ingredientsText,
        BigDecimal netWeightG,
        String netWeightUnit,
        BigDecimal servingSize,
        String servingUnit,
        BigDecimal energyKcal100,
        BigDecimal totalSugarG100,
        BigDecimal addedSugarG100,
        BigDecimal freeSugarG100,
        BigDecimal proteinG100,
        BigDecimal carbohydratesG100,
        BigDecimal fatG100,
        BigDecimal saturatedFatG100,
        BigDecimal sodiumMg100,
        String sourceUrl,
        Instant retrievedAt
    ) {}
}
