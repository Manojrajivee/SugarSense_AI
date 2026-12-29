package com.sugarsense.tracking.repository;

import com.sugarsense.tracking.entity.DailySummary;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DailySummaryRepository extends JpaRepository<DailySummary, UUID> {
    Optional<DailySummary> findByProfileIdAndLocalDate(UUID profileId, LocalDate localDate);
    List<DailySummary> findByProfileIdAndLocalDateBetweenOrderByLocalDateAsc(
        UUID profileId,
        LocalDate startDate,
        LocalDate endDate
    );
}
