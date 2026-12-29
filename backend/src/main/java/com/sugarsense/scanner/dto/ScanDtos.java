package com.sugarsense.scanner.dto;

import com.sugarsense.food.dto.FoodDtos.FoodProductView;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class ScanDtos {
    private ScanDtos() {}

    public record ParseOcrRequest(
        @NotBlank @Size(max = 10000) String rawOcrText,
        @Size(max = 100) String barcodeHint
    ) {}

    public record ParsedNutritionFields(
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
        BigDecimal confidenceScore,
        List<String> warnings
    ) {}

    public record ParseOcrResponse(
        UUID scanId,
        String resolutionStatus,
        boolean needsUserConfirmation,
        boolean autoLogged,
        ParsedNutritionFields extracted
    ) {}

    public record ConfirmOcrScanRequest(
        UUID scanId,
        @Size(max = 100) String barcode,
        @NotBlank @Size(max = 255) String productName,
        @Size(max = 150) String brand,
        @DecimalMin(value = "0.001") BigDecimal basisQuantity,
        @Size(max = 10) String basisUnit,
        @DecimalMin(value = "0.001") BigDecimal servingSize,
        @Size(max = 10) String servingUnit,
        @DecimalMin(value = "0.0") BigDecimal energyKcal,
        @DecimalMin(value = "0.0") BigDecimal totalSugarG,
        @DecimalMin(value = "0.0") BigDecimal addedSugarG,
        @DecimalMin(value = "0.0") BigDecimal freeSugarG,
        @DecimalMin(value = "0.0") BigDecimal proteinG,
        @DecimalMin(value = "0.0") BigDecimal carbohydratesG,
        @DecimalMin(value = "0.0") BigDecimal fatG
    ) {}

    public record ConfirmOcrScanResponse(
        UUID scanId,
        boolean autoLogged,
        FoodProductView product
    ) {}

    public record ScanHistoryItem(
        UUID id,
        UUID productId,
        String scanMethod,
        String rawBarcode,
        String resolutionStatus,
        Instant createdAt
    ) {}
}
