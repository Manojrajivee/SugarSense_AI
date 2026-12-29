package com.sugarsense.family.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.family.entity.FamilyGroup;
import com.sugarsense.family.entity.FamilyMember;
import com.sugarsense.family.repository.FamilyGroupRepository;
import com.sugarsense.family.repository.FamilyMemberRepository;
import com.sugarsense.tracking.entity.DailySummary;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Family Groups with strict authorization guards (Critical Test #8):
 * members can never view or modify profiles outside their active authorized group.
 */
@Service
public class FamilyService {

    private final FamilyGroupRepository groupRepository;
    private final FamilyMemberRepository memberRepository;
    private final UserProfileRepository profileRepository;
    private final DailySummaryRepository summaryRepository;

    public FamilyService(
        FamilyGroupRepository groupRepository,
        FamilyMemberRepository memberRepository,
        UserProfileRepository profileRepository,
        DailySummaryRepository summaryRepository
    ) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.profileRepository = profileRepository;
        this.summaryRepository = summaryRepository;
    }

    @Transactional
    public FamilyGroupView createGroup(UUID userId, CreateGroupRequest req) {
        UserProfile ownerProfile = requirePrimaryProfile(userId);
        FamilyGroup group = new FamilyGroup();
        group.setGroupName(req.groupName().trim());
        group.setOwnerUserId(userId);
        FamilyGroup saved = groupRepository.save(group);

        FamilyMember ownerMember = new FamilyMember();
        ownerMember.setFamilyGroupId(saved.getId());
        ownerMember.setProfileId(ownerProfile.getId());
        ownerMember.setRelationshipRole("SELF");
        ownerMember.setPermissionLevel("OWNER");
        ownerMember.setStatus("ACTIVE");
        memberRepository.save(ownerMember);

        return new FamilyGroupView(saved.getId(), saved.getGroupName(), saved.getOwnerUserId(), List.of(toMemberView(ownerMember)));
    }

    @Transactional(readOnly = true)
    public List<FamilyGroupView> listMyGroups(UUID userId) {
        UserProfile profile = requirePrimaryProfile(userId);
        List<FamilyMember> memberships = memberRepository.findByProfileIdAndStatus(profile.getId(), "ACTIVE");
        return memberships.stream()
            .map(m -> groupRepository.findById(m.getFamilyGroupId()).orElse(null))
            .filter(g -> g != null)
            .map(g -> {
                List<MemberView> members = memberRepository.findByFamilyGroupId(g.getId())
                    .stream().map(this::toMemberView).toList();
                return new FamilyGroupView(g.getId(), g.getGroupName(), g.getOwnerUserId(), members);
            })
            .toList();
    }

    @Transactional
    public MemberView addMember(UUID actorUserId, UUID groupId, AddMemberRequest req) {
        UserProfile actorProfile = requirePrimaryProfile(actorUserId);
        FamilyMember actorMembership = memberRepository.findByFamilyGroupIdAndProfileId(groupId, actorProfile.getId())
            .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "FAMILY_ACCESS_DENIED", "You do not belong to this family group."));

        if (!"ACTIVE".equals(actorMembership.getStatus())
            || (!"OWNER".equals(actorMembership.getPermissionLevel()) && !"MANAGE".equals(actorMembership.getPermissionLevel()))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FAMILY_PERMISSION_DENIED", "Only OWNER or MANAGE members can add profiles.");
        }

        FamilyMember member = new FamilyMember();
        member.setFamilyGroupId(groupId);
        member.setProfileId(req.profileId());
        member.setRelationshipRole(req.relationshipRole().trim().toUpperCase());
        member.setPermissionLevel(req.permissionLevel() != null ? req.permissionLevel() : "VIEW_ONLY");
        member.setStatus("ACTIVE");
        return toMemberView(memberRepository.save(member));
    }

    @Transactional(readOnly = true)
    public MemberSummaryView getMemberSummary(UUID actorUserId, UUID groupId, UUID targetProfileId) {
        UserProfile actorProfile = requirePrimaryProfile(actorUserId);

        // 1. Actor must be ACTIVE in this group.
        FamilyMember actorMembership = memberRepository.findByFamilyGroupIdAndProfileId(groupId, actorProfile.getId())
            .filter(m -> "ACTIVE".equals(m.getStatus()))
            .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "FAMILY_ACCESS_DENIED", "Unauthorized access to family profile."));

        // 2. Target must ALSO be ACTIVE in the exact same group.
        FamilyMember targetMembership = memberRepository.findByFamilyGroupIdAndProfileId(groupId, targetProfileId)
            .filter(m -> "ACTIVE".equals(m.getStatus()))
            .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "FAMILY_ACCESS_DENIED", "Target profile is not in this authorized group."));

        // 3. VIEW_ONLY members can view only their own profile unless promoted to MANAGE/OWNER.
        boolean isSelf = actorProfile.getId().equals(targetProfileId);
        if (!isSelf && "VIEW_ONLY".equals(actorMembership.getPermissionLevel())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FAMILY_PERMISSION_DENIED", "Insufficient permission to view another member's profile.");
        }

        UserProfile target = profileRepository.findById(targetMembership.getProfileId()).orElse(null);
        String tz = target != null ? target.getTimezone() : "Asia/Kolkata";
        LocalDate today = LocalDate.now(ZoneId.of(tz));
        DailySummary summary = summaryRepository.findByProfileIdAndLocalDate(targetProfileId, today).orElse(null);

        return new MemberSummaryView(
            targetProfileId,
            target != null ? target.getFullName() : "Member",
            today,
            summary != null ? summary.getTotalSugarG() : BigDecimal.ZERO,
            summary != null ? summary.getAddedSugarG() : BigDecimal.ZERO,
            summary != null ? summary.getUnknownSugarItems() : 0
        );
    }

    private MemberView toMemberView(FamilyMember m) {
        String name = profileRepository.findById(m.getProfileId()).map(UserProfile::getFullName).orElse("Member");
        return new MemberView(m.getId(), m.getProfileId(), name, m.getRelationshipRole(), m.getPermissionLevel(), m.getStatus());
    }

    private UserProfile requirePrimaryProfile(UUID userId) {
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PROFILE_NOT_COMPLETED", "Complete profile onboarding first."));
    }

    public record CreateGroupRequest(@NotBlank @Size(max = 150) String groupName) {}
    public record AddMemberRequest(
        @NotNull UUID profileId,
        @NotBlank @Size(max = 30) String relationshipRole,
        @Pattern(regexp = "^(MANAGE|VIEW_ONLY)$") String permissionLevel
    ) {}
    public record MemberView(UUID id, UUID profileId, String fullName, String relationshipRole, String permissionLevel, String status) {}
    public record FamilyGroupView(UUID id, String groupName, UUID ownerUserId, List<MemberView> members) {}
    public record MemberSummaryView(UUID profileId, String fullName, LocalDate localDate, BigDecimal totalSugarG, BigDecimal addedSugarG, int unknownSugarItems) {}
}
