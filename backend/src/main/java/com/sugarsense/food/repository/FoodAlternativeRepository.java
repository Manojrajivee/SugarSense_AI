package com.sugarsense.food.repository;

import com.sugarsense.food.entity.FoodAlternative;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodAlternativeRepository extends JpaRepository<FoodAlternative, UUID> {
    List<FoodAlternative> findBySourceProductId(UUID sourceProductId);
}
