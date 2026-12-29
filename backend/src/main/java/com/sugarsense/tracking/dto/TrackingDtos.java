package com.sugarsense.tracking.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class TrackingDtos {
    private TrackingDtos() {}

    public record LogFoodRequest(
        UUID clientLogId,
        @NotNull UUID productId,
        @DecimalMin(value = "0.001", message = "Consumed quantity must be positive")
        BigDecimal consumedQuantity,
        @DecimalMin(value = "0.001", message = "Serving count must be positive")
        BigDecimal servingCount,
        Instant consumedAt,
        @Pattern(
            regexp = "^(BREAKFAST|LUNCH|DINNER|SNACK|PRE_WORKOUT|POST_WORKOUT)?$",
            message = "Invalid meal type"
        )
        String mealType
    ) {}

    public record FoodLogView(
        UUID id,
        UUID clientLogId,
        UUID productId,
        String productName,
        BigDecimal consumedQuantity,
        String quantityUnit,
        Instant consumedAt,
        LocalDate localDate,
        String timezone,
        String mealType,
        BigDecimal energyKcal,
        BigDecimal proteinG,
        BigDecimal carbohydratesG,
        BigDecimal fatG,
        BigDecimal totalSugarG,
        BigDecimal addedSugarG,
        BigDecimal freeSugarG,
        boolean hasUnknownSugar,
        String dataSource
    ) {}

    public record DailySummaryView(
        LocalDate localDate,
        String timezone,
        BigDecimal totalSugarG,
        BigDecimal addedSugarG,
        BigDecimal freeSugarG,
        BigDecimal guidelineMaxG,
        int unknownSugarItems,
        int loggedItemsCount,
        String guidelineSource,
        String guidelineVersion
    ) {}
}
