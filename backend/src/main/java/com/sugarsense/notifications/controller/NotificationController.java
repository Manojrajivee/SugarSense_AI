package com.sugarsense.notifications.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.notifications.entity.Notification;
import com.sugarsense.notifications.repository.NotificationRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final UserProfileRepository profileRepository;

    public NotificationController(
        NotificationRepository notificationRepository,
        UserProfileRepository profileRepository
    ) {
        this.notificationRepository = notificationRepository;
        this.profileRepository = profileRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<List<Notification>> list(Authentication authentication) {
        UserProfile profile = requirePrimaryProfile(authentication);
        return ApiResponse.ok(notificationRepository.findTop30ByProfileIdOrderByCreatedAtDesc(profile.getId()));
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public ApiResponse<Notification> markRead(Authentication authentication, @PathVariable UUID id) {
        UserProfile profile = requirePrimaryProfile(authentication);
        Notification n = notificationRepository.findByIdAndProfileId(id, profile.getId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOTIFICATION_NOT_FOUND", "Notification not found."));
        if (n.getReadAt() == null) {
            n.setReadAt(Instant.now());
            notificationRepository.save(n);
        }
        return ApiResponse.ok(n);
    }

    private UserProfile requirePrimaryProfile(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PROFILE_NOT_COMPLETED", "Complete onboarding first."));
    }
}
