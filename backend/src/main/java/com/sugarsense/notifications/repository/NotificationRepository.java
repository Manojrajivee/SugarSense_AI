package com.sugarsense.notifications.repository;

import com.sugarsense.notifications.entity.Notification;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {
    List<Notification> findTop30ByProfileIdOrderByCreatedAtDesc(UUID profileId);
    Optional<Notification> findByIdAndProfileId(UUID id, UUID profileId);
}
