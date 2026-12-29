package com.sugarsense.gym.repository;

import com.sugarsense.gym.entity.MacroTracking;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MacroTrackingRepository extends JpaRepository<MacroTracking, UUID> {
    Optional<MacroTracking> findByProfileIdAndLocalDate(UUID profileId, LocalDate localDate);
}
