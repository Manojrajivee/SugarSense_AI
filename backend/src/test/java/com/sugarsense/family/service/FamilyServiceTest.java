package com.sugarsense.family.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.family.entity.FamilyMember;
import com.sugarsense.family.repository.FamilyGroupRepository;
import com.sugarsense.family.repository.FamilyMemberRepository;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class FamilyServiceTest {

    @Test
    void blocksUnauthorizedOutsiderFromViewingMemberSummary() {
        // Critical Test #8: family member must NOT access unauthorized profiles.
        UUID outsiderUserId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        UUID targetProfileId = UUID.randomUUID();

        UserProfile outsider = new UserProfile();
        outsider.setId(UUID.randomUUID());
        outsider.setUserId(outsiderUserId);

        FamilyMemberRepository memberRepo = mock(FamilyMemberRepository.class);
        UserProfileRepository profileRepo = mock(UserProfileRepository.class);

        when(profileRepo.findByUserIdAndPrimaryTrue(outsiderUserId)).thenReturn(Optional.of(outsider));
        when(memberRepo.findByFamilyGroupIdAndProfileId(groupId, outsider.getId())).thenReturn(Optional.empty());

        FamilyService service = new FamilyService(
            mock(FamilyGroupRepository.class), memberRepo, profileRepo, mock(DailySummaryRepository.class)
        );

        ApiException ex = assertThrows(
            ApiException.class,
            () -> service.getMemberSummary(outsiderUserId, groupId, targetProfileId)
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }

    @Test
    void viewOnlyMemberCannotInspectAnotherMembersProfile() {
        UUID userId = UUID.randomUUID();
        UUID groupId = UUID.randomUUID();
        UUID otherProfileId = UUID.randomUUID();

        UserProfile viewer = new UserProfile();
        viewer.setId(UUID.randomUUID());
        viewer.setUserId(userId);

        FamilyMember viewerMember = new FamilyMember();
        viewerMember.setFamilyGroupId(groupId);
        viewerMember.setProfileId(viewer.getId());
        viewerMember.setPermissionLevel("VIEW_ONLY");
        viewerMember.setStatus("ACTIVE");

        FamilyMember otherMember = new FamilyMember();
        otherMember.setFamilyGroupId(groupId);
        otherMember.setProfileId(otherProfileId);
        otherMember.setPermissionLevel("OWNER");
        otherMember.setStatus("ACTIVE");

        FamilyMemberRepository memberRepo = mock(FamilyMemberRepository.class);
        UserProfileRepository profileRepo = mock(UserProfileRepository.class);

        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.of(viewer));
        when(memberRepo.findByFamilyGroupIdAndProfileId(groupId, viewer.getId())).thenReturn(Optional.of(viewerMember));
        when(memberRepo.findByFamilyGroupIdAndProfileId(groupId, otherProfileId)).thenReturn(Optional.of(otherMember));

        FamilyService service = new FamilyService(
            mock(FamilyGroupRepository.class), memberRepo, profileRepo, mock(DailySummaryRepository.class)
        );

        ApiException ex = assertThrows(
            ApiException.class,
            () -> service.getMemberSummary(userId, groupId, otherProfileId)
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
    }
}
