package com.sugarsense.family.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.family.service.FamilyService;
import com.sugarsense.family.service.FamilyService.AddMemberRequest;
import com.sugarsense.family.service.FamilyService.CreateGroupRequest;
import com.sugarsense.family.service.FamilyService.FamilyGroupView;
import com.sugarsense.family.service.FamilyService.MemberSummaryView;
import com.sugarsense.family.service.FamilyService.MemberView;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/family")
public class FamilyController {

    private final FamilyService familyService;

    public FamilyController(FamilyService familyService) {
        this.familyService = familyService;
    }

    @PostMapping("/groups")
    public ResponseEntity<ApiResponse<FamilyGroupView>> createGroup(
        Authentication authentication,
        @Valid @RequestBody CreateGroupRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(familyService.createGroup(requireUserId(authentication), request)));
    }

    @GetMapping("/groups")
    public ApiResponse<List<FamilyGroupView>> listGroups(Authentication authentication) {
        return ApiResponse.ok(familyService.listMyGroups(requireUserId(authentication)));
    }

    @PostMapping("/groups/{groupId}/members")
    public ResponseEntity<ApiResponse<MemberView>> addMember(
        Authentication authentication,
        @PathVariable UUID groupId,
        @Valid @RequestBody AddMemberRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(familyService.addMember(requireUserId(authentication), groupId, request)));
    }

    @GetMapping("/groups/{groupId}/members/{profileId}/summary")
    public ApiResponse<MemberSummaryView> memberSummary(
        Authentication authentication,
        @PathVariable UUID groupId,
        @PathVariable UUID profileId
    ) {
        return ApiResponse.ok(familyService.getMemberSummary(requireUserId(authentication), groupId, profileId));
    }

    private UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return userId;
    }
}
