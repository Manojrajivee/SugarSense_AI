package com.sugarsense.integration.openfoodfacts;

import java.math.BigDecimal;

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
        BigDecimal servingSize,
        String servingUnit,
        BigDecimal energyKcal100,
        BigDecimal totalSugarG100,
        BigDecimal addedSugarG100,
        BigDecimal freeSugarG100,
        BigDecimal proteinG100,
        BigDecimal carbohydratesG100,
        BigDecimal fatG100
    ) {}
}
