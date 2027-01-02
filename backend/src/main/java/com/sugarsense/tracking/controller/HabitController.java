package com.sugarsense.tracking.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.tracking.service.HabitStreakService;
import com.sugarsense.tracking.service.HabitStreakService.HabitStreaksView;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/habits")
public class HabitController {

    private final HabitStreakService streakService;

    public HabitController(HabitStreakService streakService) {
        this.streakService = streakService;
    }

    @GetMapping("/streaks")
    public ApiResponse<HabitStreaksView> getStreaks(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return ApiResponse.ok(streakService.getMyStreaks(userId));
    }
}
