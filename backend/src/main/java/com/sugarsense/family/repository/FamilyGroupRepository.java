package com.sugarsense.family.repository;

import com.sugarsense.family.entity.FamilyGroup;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FamilyGroupRepository extends JpaRepository<FamilyGroup, UUID> {
    List<FamilyGroup> findByOwnerUserIdOrderByCreatedAtDesc(UUID ownerUserId);
}
