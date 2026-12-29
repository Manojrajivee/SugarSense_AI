package com.sugarsense.gym.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.gym.service.GymNutritionEngine;
import com.sugarsense.gym.service.GymNutritionEngine.GymProfileView;
import com.sugarsense.gym.service.GymNutritionEngine.MacroSummaryView;
import com.sugarsense.gym.service.GymNutritionEngine.UpsertGymProfileRequest;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/gym")
public class GymController {

    private final GymNutritionEngine gymEngine;

    public GymController(GymNutritionEngine gymEngine) {
        this.gymEngine = gymEngine;
    }

    @GetMapping("/profile")
    public ApiResponse<GymProfileView> getProfile(Authentication authentication) {
        return ApiResponse.ok(gymEngine.getGymProfile(requireUserId(authentication)));
    }

    @PutMapping("/profile")
    public ApiResponse<GymProfileView> upsertProfile(
        Authentication authentication,
        @Valid @RequestBody UpsertGymProfileRequest request
    ) {
        return ApiResponse.ok(gymEngine.upsertGymProfile(requireUserId(authentication), request));
    }

    @GetMapping("/macros")
    public ApiResponse<MacroSummaryView> getMacros(
        Authentication authentication,
        @RequestParam(name = "date", required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ApiResponse.ok(gymEngine.calculateAndSyncDailyMacros(requireUserId(authentication), date));
    }

    private UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return userId;
    }
}
