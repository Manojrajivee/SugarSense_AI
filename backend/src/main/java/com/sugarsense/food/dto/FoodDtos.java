package com.sugarsense.food.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.UUID;

public final class FoodDtos {
    private FoodDtos() {}

    public record NutritionView(
        UUID id,
        BigDecimal basisQuantity,
        String basisUnit,
        BigDecimal servingSize,
        String servingUnit,
        BigDecimal energyKcal,
        BigDecimal totalSugarG,
        BigDecimal addedSugarG,
        BigDecimal freeSugarG,
        BigDecimal proteinG,
        BigDecimal carbohydratesG,
        BigDecimal fatG,
        String dataSource,
        String verificationStatus,
        boolean hasUnknownSugar
    ) {}

    public record FoodProductView(
        UUID id,
        String barcode,
        String productName,
        String brand,
        String category,
        String countryCode,
        String dataSource,
        String verificationStatus,
        NutritionView nutrition,
        boolean needsUserConfirmation
    ) {}

    public record BarcodeLookupResponse(
        String resolutionStatus,
        String message,
        FoodProductView product,
        boolean autoLogged
    ) {}

    public record CreateFoodRequest(
        @Size(max = 100) String barcode,
        @NotBlank @Size(max = 255) String productName,
        @Size(max = 150) String brand,
        @Size(max = 100) String category,
        @Size(max = 5) String countryCode,
        @DecimalMin(value = "0.001", message = "Basis quantity must be positive")
        BigDecimal basisQuantity,
        @Size(max = 10) String basisUnit,
        @DecimalMin(value = "0.001", message = "Serving size must be positive")
        BigDecimal servingSize,
        @Size(max = 10) String servingUnit,
        @DecimalMin(value = "0.0") BigDecimal energyKcal,
        @DecimalMin(value = "0.0") BigDecimal totalSugarG,
        @DecimalMin(value = "0.0") BigDecimal addedSugarG,
        @DecimalMin(value = "0.0") BigDecimal freeSugarG,
        @DecimalMin(value = "0.0") BigDecimal proteinG,
        @DecimalMin(value = "0.0") BigDecimal carbohydratesG,
        @DecimalMin(value = "0.0") BigDecimal fatG
    ) {}
}
