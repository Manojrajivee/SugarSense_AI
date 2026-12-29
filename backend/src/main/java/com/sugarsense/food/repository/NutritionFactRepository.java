package com.sugarsense.food.repository;

import com.sugarsense.food.entity.NutritionFact;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NutritionFactRepository extends JpaRepository<NutritionFact, UUID> {
    Optional<NutritionFact> findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(UUID productId);
}
