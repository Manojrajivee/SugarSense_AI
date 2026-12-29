package com.sugarsense.goals.repository;

import com.sugarsense.goals.entity.DailyGoal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DailyGoalRepository extends JpaRepository<DailyGoal, UUID> {
    List<DailyGoal> findByProfileIdAndActiveTrueOrderByGoalTypeAsc(UUID profileId);
    Optional<DailyGoal> findByProfileIdAndGoalTypeAndActiveTrue(UUID profileId, String goalType);
}
