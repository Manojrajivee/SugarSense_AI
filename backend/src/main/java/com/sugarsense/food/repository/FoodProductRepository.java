package com.sugarsense.food.repository;

import com.sugarsense.food.entity.FoodProduct;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodProductRepository extends JpaRepository<FoodProduct, UUID> {
    Optional<FoodProduct> findByBarcode(String barcode);
    List<FoodProduct> findTop20ByProductNameContainingIgnoreCaseOrderByProductNameAsc(String query);
}
