package com.sugarsense.goals.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.goals.entity.DailyGoal;
import com.sugarsense.goals.repository.DailyGoalRepository;
import com.sugarsense.guidelines.service.GuidelineEngine;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GoalService {

    private final DailyGoalRepository goalRepository;
    private final UserProfileRepository profileRepository;
    private final GuidelineEngine guidelineEngine;

    public GoalService(
        DailyGoalRepository goalRepository,
        UserProfileRepository profileRepository,
        GuidelineEngine guidelineEngine
    ) {
        this.goalRepository = goalRepository;
        this.profileRepository = profileRepository;
        this.guidelineEngine = guidelineEngine;
    }

    @Transactional(readOnly = true)
    public List<GoalView> getMyGoals(UUID userId) {
        UserProfile profile = requirePrimaryProfile(userId);
        return goalRepository.findByProfileIdAndActiveTrueOrderByGoalTypeAsc(profile.getId())
            .stream()
            .map(g -> new GoalView(g.getId(), g.getGoalType(), g.getTargetValue(), g.getUnit(), g.getGuidelineRuleId()))
            .toList();
    }

    @Transactional
    public GoalView upsertGoal(UUID userId, UpsertGoalRequest request) {
        UserProfile profile = requirePrimaryProfile(userId);
        DailyGoal goal = goalRepository
            .findByProfileIdAndGoalTypeAndActiveTrue(profile.getId(), request.goalType())
            .orElseGet(() -> {
                DailyGoal g = new DailyGoal();
                g.setProfileId(profile.getId());
                g.setGoalType(request.goalType());
                g.setActive(true);
                return g;
            });

        goal.setTargetValue(request.targetValue());
        goal.setUnit(request.unit() != null && !request.unit().isBlank() ? request.unit().trim() : "g");
        if ("FREE_SUGAR".equals(request.goalType()) || "ADDED_SUGAR".equals(request.goalType())) {
            goal.setGuidelineRuleId(guidelineEngine.resolveForUser(userId, null).ruleId());
        }

        DailyGoal saved = goalRepository.save(goal);
        return new GoalView(saved.getId(), saved.getGoalType(), saved.getTargetValue(), saved.getUnit(), saved.getGuidelineRuleId());
    }

    private UserProfile requirePrimaryProfile(UUID userId) {
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "PROFILE_NOT_COMPLETED",
                "Complete profile onboarding before setting goals."
            ));
    }

    public record UpsertGoalRequest(
        @NotBlank
        @Pattern(regexp = "^(TOTAL_SUGAR|ADDED_SUGAR|FREE_SUGAR|CALORIES|PROTEIN|CARBS|FAT)$")
        String goalType,
        @NotNull @DecimalMin("0.0") BigDecimal targetValue,
        String unit
    ) {}

    public record GoalView(UUID id, String goalType, BigDecimal targetValue, String unit, UUID guidelineRuleId) {}
}
