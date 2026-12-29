package com.sugarsense.admin.repository;

import com.sugarsense.admin.entity.AuditEvent;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditEventRepository extends JpaRepository<AuditEvent, UUID> {
    List<AuditEvent> findTop50ByOrderByCreatedAtDesc();
}
