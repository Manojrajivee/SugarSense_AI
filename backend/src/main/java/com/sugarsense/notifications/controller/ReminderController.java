package com.sugarsense.notifications.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.notifications.entity.UserReminder;
import com.sugarsense.notifications.repository.UserReminderRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reminders")
public class ReminderController {

    private final UserReminderRepository reminderRepository;
    private final UserProfileRepository profileRepository;

    public ReminderController(
        UserReminderRepository reminderRepository,
        UserProfileRepository profileRepository
    ) {
        this.reminderRepository = reminderRepository;
        this.profileRepository = profileRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<List<ReminderView>> list(Authentication authentication) {
        UserProfile profile = requireProfile(authentication);
        List<ReminderView> views = reminderRepository.findByProfileIdOrderByReminderTypeAsc(profile.getId())
            .stream()
            .map(r -> new ReminderView(r.getId(), r.getReminderType(), r.isEnabled(), r.getReminderTime(), r.getTimezone()))
            .toList();
        return ApiResponse.ok(views);
    }

    @PutMapping
    @Transactional
    public ApiResponse<ReminderView> upsert(
        Authentication authentication,
        @Valid @RequestBody UpsertReminderRequest request
    ) {
        UserProfile profile = requireProfile(authentication);
        UserReminder reminder = reminderRepository
            .findByProfileIdAndReminderType(profile.getId(), request.reminderType())
            .orElseGet(() -> {
                UserReminder r = new UserReminder();
                r.setProfileId(profile.getId());
                r.setReminderType(request.reminderType());
                return r;
            });

        reminder.setEnabled(request.enabled());
        reminder.setReminderTime(request.reminderTime());
        reminder.setTimezone(profile.getTimezone());
        UserReminder saved = reminderRepository.save(reminder);

        return ApiResponse.ok(new ReminderView(
            saved.getId(), saved.getReminderType(), saved.isEnabled(), saved.getReminderTime(), saved.getTimezone()
        ));
    }

    private UserProfile requireProfile(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PROFILE_NOT_COMPLETED", "Complete onboarding first."));
    }

    public record UpsertReminderRequest(
        @NotBlank
        @Pattern(regexp = "^(DAILY_LOGGING|CHECK_LABELS|DAILY_REVIEW|WEEKLY_REPORT|PERSONAL_GOAL)$")
        String reminderType,
        boolean enabled,
        @NotBlank
        @Pattern(regexp = "^([01][0-9]|2[0-3]):[0-5][0-9]$", message = "Use HH:mm 24-hour format")
        String reminderTime
    ) {}

    public record ReminderView(UUID id, String reminderType, boolean enabled, String reminderTime, String timezone) {}
}
