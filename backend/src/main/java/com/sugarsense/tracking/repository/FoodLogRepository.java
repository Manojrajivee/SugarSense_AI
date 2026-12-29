package com.sugarsense.tracking.repository;

import com.sugarsense.tracking.entity.FoodLog;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FoodLogRepository extends JpaRepository<FoodLog, UUID> {
    Optional<FoodLog> findByClientLogId(UUID clientLogId);
    Optional<FoodLog> findByIdAndProfileId(UUID id, UUID profileId);
    List<FoodLog> findByProfileIdAndLocalDateOrderByConsumedAtDesc(UUID profileId, LocalDate localDate);
    List<FoodLog> findByProfileIdAndLocalDateBetweenOrderByLocalDateAsc(
        UUID profileId,
        LocalDate startDate,
        LocalDate endDate
    );
}
