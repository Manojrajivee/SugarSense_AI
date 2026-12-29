package com.sugarsense.user.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.user.dto.ProfileDtos.MeProfileResponse;
import com.sugarsense.user.dto.ProfileDtos.PreferencesView;
import com.sugarsense.user.dto.ProfileDtos.UpdatePreferencesRequest;
import com.sugarsense.user.dto.ProfileDtos.UpsertProfileRequest;
import com.sugarsense.user.service.ProfileService;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/profiles")
public class ProfileController {

    private final ProfileService profileService;

    public ProfileController(ProfileService profileService) {
        this.profileService = profileService;
    }

    @GetMapping("/me")
    public ApiResponse<MeProfileResponse> getMe(Authentication authentication) {
        return ApiResponse.ok(profileService.getMyProfile(requireUserId(authentication)));
    }

    @PutMapping("/me")
    public ApiResponse<MeProfileResponse> upsertMe(
        Authentication authentication,
        @Valid @RequestBody UpsertProfileRequest request
    ) {
        return ApiResponse.ok(profileService.upsertMyProfile(requireUserId(authentication), request));
    }

    @PatchMapping("/me/preferences")
    public ApiResponse<PreferencesView> updatePreferences(
        Authentication authentication,
        @Valid @RequestBody UpdatePreferencesRequest request
    ) {
        return ApiResponse.ok(profileService.updateMyPreferences(requireUserId(authentication), request));
    }

    private UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return userId;
    }
}
