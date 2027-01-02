package com.sugarsense.tracking.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;

import com.sugarsense.scanner.repository.FoodScanRepository;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.time.LocalDate;
import java.util.Set;
import org.junit.jupiter.api.Test;

class HabitStreakServiceTest {

    private final HabitStreakService service = new HabitStreakService(
        mock(DailySummaryRepository.class),
        mock(FoodScanRepository.class),
        mock(UserProfileRepository.class),
        new AgeCategoryService()
    );

    @Test
    void countsConsecutiveDaysIncludingYesterdayGraceWindow() {
        LocalDate today = LocalDate.of(2026, 12, 30);
        // Active today + past 2 days = 3-day streak
        assertEquals(3, service.countConsecutiveDays(Set.of(today, today.minusDays(1), today.minusDays(2)), today));
        // Not logged today yet, still keeps yesterday's 2-day streak gently
        assertEquals(2, service.countConsecutiveDays(Set.of(today.minusDays(1), today.minusDays(2)), today));
        // Missed 2+ days resets gently to 0
        assertEquals(0, service.countConsecutiveDays(Set.of(today.minusDays(3)), today));
    }
}
