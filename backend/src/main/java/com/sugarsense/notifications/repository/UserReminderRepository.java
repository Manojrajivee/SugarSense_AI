package com.sugarsense.notifications.repository;

import com.sugarsense.notifications.entity.UserReminder;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserReminderRepository extends JpaRepository<UserReminder, UUID> {
    List<UserReminder> findByProfileIdOrderByReminderTypeAsc(UUID profileId);
    Optional<UserReminder> findByProfileIdAndReminderType(UUID profileId, String reminderType);
}
