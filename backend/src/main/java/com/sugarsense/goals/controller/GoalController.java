package com.sugarsense.goals.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.goals.service.GoalService;
import com.sugarsense.goals.service.GoalService.GoalView;
import com.sugarsense.goals.service.GoalService.UpsertGoalRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/goals")
public class GoalController {

    private final GoalService goalService;

    public GoalController(GoalService goalService) {
        this.goalService = goalService;
    }

    @GetMapping
    public ApiResponse<List<GoalView>> getMyGoals(Authentication authentication) {
        return ApiResponse.ok(goalService.getMyGoals(requireUserId(authentication)));
    }

    @PutMapping
    public ApiResponse<GoalView> upsertGoal(
        Authentication authentication,
        @Valid @RequestBody UpsertGoalRequest request
    ) {
        return ApiResponse.ok(goalService.upsertGoal(requireUserId(authentication), request));
    }

    private UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return userId;
    }
}
