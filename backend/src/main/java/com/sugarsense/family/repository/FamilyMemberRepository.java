package com.sugarsense.family.repository;

import com.sugarsense.family.entity.FamilyMember;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FamilyMemberRepository extends JpaRepository<FamilyMember, UUID> {
    List<FamilyMember> findByFamilyGroupId(UUID familyGroupId);
    List<FamilyMember> findByProfileIdAndStatus(UUID profileId, String status);
    Optional<FamilyMember> findByFamilyGroupIdAndProfileId(UUID familyGroupId, UUID profileId);
}
