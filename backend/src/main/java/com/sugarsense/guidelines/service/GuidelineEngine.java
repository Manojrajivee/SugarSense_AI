package com.sugarsense.guidelines.service;

import com.sugarsense.guidelines.dto.GuidelineDtos.GuidelineCatalogItem;
import com.sugarsense.guidelines.dto.GuidelineDtos.GuidelineRuleView;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.entity.GuidelineRule;
import com.sugarsense.guidelines.entity.NutritionGuideline;
import com.sugarsense.guidelines.repository.GuidelineRuleRepository;
import com.sugarsense.guidelines.repository.NutritionGuidelineRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Deterministic versioned Guideline Engine.
 * Sugar energy conversion: 4 kcal per gram of sugar.
 * Formula: maxGrams = (energyKcal * percentOfEnergy / 100) / 4
 */
@Service
public class GuidelineEngine {

    private static final BigDecimal KCAL_PER_GRAM_SUGAR = new BigDecimal("4");
    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");
    private static final BigDecimal DEFAULT_ADULT_REF_KCAL = new BigDecimal("2000");

    private final NutritionGuidelineRepository guidelineRepository;
    private final GuidelineRuleRepository ruleRepository;
    private final UserProfileRepository profileRepository;
    private final AgeCategoryService ageCategoryService;

    public GuidelineEngine(
        NutritionGuidelineRepository guidelineRepository,
        GuidelineRuleRepository ruleRepository,
        UserProfileRepository profileRepository,
        AgeCategoryService ageCategoryService
    ) {
        this.guidelineRepository = guidelineRepository;
        this.ruleRepository = ruleRepository;
        this.profileRepository = profileRepository;
        this.ageCategoryService = ageCategoryService;
    }

    @Transactional(readOnly = true)
    public List<GuidelineCatalogItem> getActiveCatalog() {
        List<NutritionGuideline> active = guidelineRepository.findByActiveTrueOrderByEffectiveFromDesc();
        if (active.isEmpty()) {
            return List.of();
        }
        List<UUID> ids = active.stream().map(NutritionGuideline::getId).toList();
        Map<UUID, List<GuidelineRule>> byGuideline = ruleRepository.findByGuidelineIdIn(ids)
            .stream()
            .collect(Collectors.groupingBy(GuidelineRule::getGuidelineId));

        return active.stream().map(g -> new GuidelineCatalogItem(
            g.getId(),
            g.getSourceBody(),
            g.getCode(),
            g.getVersion(),
            g.getTitle(),
            g.getSourceUrl(),
            g.getEffectiveFrom(),
            byGuideline.getOrDefault(g.getId(), List.of()).stream().map(r -> new GuidelineRuleView(
                r.getId(),
                r.getAgeCategory(),
                r.getSugarType(),
                r.getRecommendationType(),
                r.getPercentOfEnergy(),
                r.getFixedMaxG(),
                r.isRequiresEnergyRef(),
                r.getNotes()
            )).toList()
        )).toList();
    }

    @Transactional(readOnly = true)
    public ResolvedGuidelineReference resolveForUser(UUID userId, BigDecimal explicitEnergyKcal) {
        UserProfile profile = profileRepository.findByUserIdAndPrimaryTrue(userId).orElse(null);
        String ageCategory = "UNKNOWN";
        if (profile != null && profile.getDateOfBirth() != null) {
            var zone = ageCategoryService.validateTimezone(profile.getTimezone());
            ageCategory = ageCategoryService.classify(profile.getDateOfBirth(), LocalDate.now(zone));
        }

        // Critical Test #6: match age-specific rule strictly without silently treating children as adults.
        String lookupCategory = "OLDER_ADULT".equals(ageCategory) || "ADOLESCENT".equals(ageCategory)
            ? "ADULT"
            : ageCategory;

        if ("UNKNOWN".equals(lookupCategory) || "INFANT".equals(lookupCategory)) {
            return new ResolvedGuidelineReference(
                "PROFILE_INCOMPLETE_OR_SPECIALIST_REQUIRED",
                null,
                null,
                null,
                ageCategory,
                "FREE_SUGAR",
                null,
                null,
                explicitEnergyKcal,
                "Age category requires verified date of birth (or pediatric guidance for infants < 2 years).",
                null,
                null
            );
        }

        List<GuidelineRule> rules = ruleRepository.findByAgeCategoryAndSugarType(lookupCategory, "FREE_SUGAR");
        GuidelineRule selected = rules.stream()
            .filter(r -> "STRONG".equals(r.getRecommendationType()))
            .findFirst()
            .orElse(rules.stream().findFirst().orElse(null));

        if (selected == null) {
            return new ResolvedGuidelineReference(
                "NO_MATCHING_RULE",
                null,
                null,
                null,
                ageCategory,
                "FREE_SUGAR",
                null,
                null,
                explicitEnergyKcal,
                "No active guideline rule matched this age category.",
                null,
                null
            );
        }

        NutritionGuideline guideline = guidelineRepository.findById(selected.getGuidelineId()).orElse(null);
        BigDecimal energyUsed = explicitEnergyKcal;
        String energyNote = "User-provided daily energy basis.";

        if (energyUsed == null) {
            if ("CHILD".equals(lookupCategory)) {
                // Do not silently assume adult 2000 kcal for children!
                return new ResolvedGuidelineReference(
                    "ENERGY_BASIS_REQUIRED",
                    guideline != null ? guideline.getSourceBody() : null,
                    guideline != null ? guideline.getCode() : null,
                    guideline != null ? guideline.getVersion() : null,
                    ageCategory,
                    selected.getSugarType(),
                    selected.getRecommendationType(),
                    selected.getPercentOfEnergy(),
                    null,
                    "Child guideline requires an explicit validated energy intake (kcal) basis.",
                    null,
                    selected.getId()
                );
            }
            energyUsed = DEFAULT_ADULT_REF_KCAL;
            energyNote = "Standard 2000 kcal adult reference (update with personalized energy target when available).";
        }

        BigDecimal maxGrams = computeMaxGrams(selected, energyUsed);
        return new ResolvedGuidelineReference(
            "RESOLVED",
            guideline != null ? guideline.getSourceBody() : null,
            guideline != null ? guideline.getCode() : null,
            guideline != null ? guideline.getVersion() : null,
            ageCategory,
            selected.getSugarType(),
            selected.getRecommendationType(),
            selected.getPercentOfEnergy(),
            energyUsed,
            energyNote,
            maxGrams,
            selected.getId()
        );
    }

    public BigDecimal computeMaxGrams(GuidelineRule rule, BigDecimal energyKcal) {
        if (rule.getFixedMaxG() != null) {
            return rule.getFixedMaxG().setScale(3, RoundingMode.HALF_UP);
        }
        if (rule.getPercentOfEnergy() == null || energyKcal == null || energyKcal.compareTo(BigDecimal.ZERO) <= 0) {
            return null;
        }
        return energyKcal
            .multiply(rule.getPercentOfEnergy())
            .divide(ONE_HUNDRED, 6, RoundingMode.HALF_UP)
            .divide(KCAL_PER_GRAM_SUGAR, 3, RoundingMode.HALF_UP);
    }
}
