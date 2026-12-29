package com.sugarsense.guidelines.repository;

import com.sugarsense.guidelines.entity.NutritionGuideline;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NutritionGuidelineRepository extends JpaRepository<NutritionGuideline, UUID> {
    List<NutritionGuideline> findByActiveTrueOrderByEffectiveFromDesc();
}
