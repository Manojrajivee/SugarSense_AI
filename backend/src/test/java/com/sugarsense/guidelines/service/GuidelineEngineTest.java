package com.sugarsense.guidelines.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.entity.GuidelineRule;
import com.sugarsense.guidelines.entity.NutritionGuideline;
import com.sugarsense.guidelines.repository.GuidelineRuleRepository;
import com.sugarsense.guidelines.repository.NutritionGuidelineRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class GuidelineEngineTest {

    @Test
    void childProfileRequiresExplicitEnergyBasisInsteadOfAdult2000Kcal() {
        // Critical Test #6: children must NOT silently receive adult 2000 kcal targets.
        UUID userId = UUID.randomUUID();
        UUID guidelineId = UUID.randomUUID();

        UserProfile child = new UserProfile();
        child.setUserId(userId);
        child.setDateOfBirth(LocalDate.now().minusYears(8));
        child.setTimezone("Asia/Kolkata");

        GuidelineRule childRule = new GuidelineRule();
        childRule.setId(UUID.randomUUID());
        childRule.setGuidelineId(guidelineId);
        childRule.setAgeCategory("CHILD");
        childRule.setSugarType("FREE_SUGAR");
        childRule.setRecommendationType("STRONG");
        childRule.setPercentOfEnergy(new BigDecimal("10.00"));

        NutritionGuidelineRepository guidelineRepo = mock(NutritionGuidelineRepository.class);
        GuidelineRuleRepository ruleRepo = mock(GuidelineRuleRepository.class);
        UserProfileRepository profileRepo = mock(UserProfileRepository.class);

        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.of(child));
        when(ruleRepo.findByAgeCategoryAndSugarType("CHILD", "FREE_SUGAR")).thenReturn(List.of(childRule));
        when(guidelineRepo.findById(guidelineId)).thenReturn(Optional.of(mock(NutritionGuideline.class)));

        GuidelineEngine engine = new GuidelineEngine(guidelineRepo, ruleRepo, profileRepo, new AgeCategoryService());

        ResolvedGuidelineReference withoutEnergy = engine.resolveForUser(userId, null);
        assertEquals("CHILD", withoutEnergy.ageCategory());
        assertEquals("ENERGY_BASIS_REQUIRED", withoutEnergy.status());
        assertNull(withoutEnergy.maxGrams());

        // With explicit validated energy basis (1400 kcal -> 10% = 140 kcal / 4 = 35 g)
        ResolvedGuidelineReference withEnergy = engine.resolveForUser(userId, new BigDecimal("1400"));
        assertEquals("RESOLVED", withEnergy.status());
        assertEquals(0, new BigDecimal("35.000").compareTo(withEnergy.maxGrams()));
    }

    @Test
    void computesWhoTenPercentFor2000KcalAdult() {
        GuidelineRule rule = new GuidelineRule();
        rule.setPercentOfEnergy(new BigDecimal("10.00"));
        GuidelineEngine engine = new GuidelineEngine(
            mock(NutritionGuidelineRepository.class),
            mock(GuidelineRuleRepository.class),
            mock(UserProfileRepository.class),
            new AgeCategoryService()
        );
        // 2000 kcal * 10% / 4 kcal/g = 50.000 g
        assertEquals(0, new BigDecimal("50.000").compareTo(engine.computeMaxGrams(rule, new BigDecimal("2000"))));
    }
}
