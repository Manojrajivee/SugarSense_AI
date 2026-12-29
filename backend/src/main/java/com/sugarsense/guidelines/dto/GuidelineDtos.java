package com.sugarsense.guidelines.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public final class GuidelineDtos {
    private GuidelineDtos() {}

    public record GuidelineRuleView(
        UUID ruleId,
        String ageCategory,
        String sugarType,
        String recommendationType,
        BigDecimal percentOfEnergy,
        BigDecimal fixedMaxG,
        boolean requiresEnergyRef,
        String notes
    ) {}

    public record GuidelineCatalogItem(
        UUID id,
        String sourceBody,
        String code,
        String version,
        String title,
        String sourceUrl,
        LocalDate effectiveFrom,
        List<GuidelineRuleView> rules
    ) {}

    public record ResolvedGuidelineReference(
        String status,
        String sourceBody,
        String guidelineCode,
        String version,
        String ageCategory,
        String sugarType,
        String recommendationType,
        BigDecimal percentOfEnergy,
        BigDecimal energyKcalUsed,
        String energyBasisNote,
        BigDecimal maxGrams,
        UUID ruleId
    ) {}
}
