package com.sugarsense.guidelines.repository;

import com.sugarsense.guidelines.entity.GuidelineRule;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GuidelineRuleRepository extends JpaRepository<GuidelineRule, UUID> {
    List<GuidelineRule> findByGuidelineIdIn(List<UUID> guidelineIds);
    List<GuidelineRule> findByAgeCategoryAndSugarType(String ageCategory, String sugarType);
}
