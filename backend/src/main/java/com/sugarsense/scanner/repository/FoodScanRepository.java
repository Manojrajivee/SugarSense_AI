package com.sugarsense.scanner.repository;

import com.sugarsense.scanner.entity.FoodScan;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodScanRepository extends JpaRepository<FoodScan, UUID> {
    List<FoodScan> findTop20ByProfileIdOrderByCreatedAtDesc(UUID profileId);
    Optional<FoodScan> findByIdAndProfileId(UUID id, UUID profileId);
}
