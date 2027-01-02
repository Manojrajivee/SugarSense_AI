package com.sugarsense.tracking.service;

import com.sugarsense.scanner.entity.FoodScan;
import com.sugarsense.scanner.repository.FoodScanRepository;
import com.sugarsense.tracking.entity.DailySummary;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Positive, non-shaming Habit Streak tracker.
 * Never rewards unhealthy food restriction — rewards mindful tracking and label checks.
 */
@Service
public class HabitStreakService {

    private final DailySummaryRepository summaryRepository;
    private final FoodScanRepository scanRepository;
    private final UserProfileRepository profileRepository;
    private final AgeCategoryService ageCategoryService;

    public HabitStreakService(
        DailySummaryRepository summaryRepository,
        FoodScanRepository scanRepository,
        UserProfileRepository profileRepository,
        AgeCategoryService ageCategoryService
    ) {
        this.summaryRepository = summaryRepository;
        this.scanRepository = scanRepository;
        this.profileRepository = profileRepository;
        this.ageCategoryService = ageCategoryService;
    }

    @Transactional(readOnly = true)
    public HabitStreaksView getMyStreaks(UUID userId) {
        UserProfile profile = profileRepository.findByUserIdAndPrimaryTrue(userId).orElse(null);
        if (profile == null) {
            return new HabitStreaksView(0, 0, 0, "Complete your profile to begin tracking mindful habits!");
        }

        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        LocalDate today = LocalDate.now(zone);
        LocalDate start = today.minusDays(29);

        Set<LocalDate> loggedDates = summaryRepository
            .findByProfileIdAndLocalDateBetweenOrderByLocalDateAsc(profile.getId(), start, today)
            .stream()
            .filter(s -> s.getLoggedItemsCount() > 0)
            .map(DailySummary::getLocalDate)
            .collect(Collectors.toSet());

        List<FoodScan> recentScans = scanRepository.findTop20ByProfileIdOrderByCreatedAtDesc(profile.getId());
        Set<LocalDate> scanDates = recentScans.stream()
            .map(s -> s.getCreatedAt().atZone(zone).toLocalDate())
            .collect(Collectors.toSet());

        int loggingStreak = countConsecutiveDays(loggedDates, today);
        int labelCheckStreak = countConsecutiveDays(scanDates, today);
        int activeLast14 = (int) loggedDates.stream()
            .filter(d -> !d.isBefore(today.minusDays(13)))
            .count();

        String encouragement = loggingStreak >= 3
            ? "Great consistency checking your daily sugar awareness!"
            : activeLast14 > 0
                ? "Every day you check a label builds lasting awareness."
                : "Start anytime — zero pressure, just simple awareness.";

        return new HabitStreaksView(loggingStreak, labelCheckStreak, activeLast14, encouragement);
    }

    int countConsecutiveDays(Set<LocalDate> dates, LocalDate today) {
        int streak = 0;
        LocalDate cursor = dates.contains(today) ? today : today.minusDays(1);
        while (dates.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    public record HabitStreaksView(
        int dailyLoggingStreak,
        int labelCheckStreak,
        int activeDaysLast14,
        String encouragement
    ) {}
}
