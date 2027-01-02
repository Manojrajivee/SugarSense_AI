package com.sugarsense.reports.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.tracking.entity.DailySummary;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final DailySummaryRepository summaryRepository;
    private final UserProfileRepository profileRepository;
    private final AgeCategoryService ageCategoryService;

    public ReportController(
        DailySummaryRepository summaryRepository,
        UserProfileRepository profileRepository,
        AgeCategoryService ageCategoryService
    ) {
        this.summaryRepository = summaryRepository;
        this.profileRepository = profileRepository;
        this.ageCategoryService = ageCategoryService;
    }

    @GetMapping("/weekly")
    public ApiResponse<WeeklyReportResponse> weekly(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        UserProfile profile = profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "PROFILE_NOT_COMPLETED",
                "Complete profile onboarding to view reports."
            ));

        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        LocalDate end = LocalDate.now(zone);
        LocalDate start = end.minusDays(6);

        Map<LocalDate, DailySummary> byDate = summaryRepository
            .findByProfileIdAndLocalDateBetweenOrderByLocalDateAsc(profile.getId(), start, end)
            .stream()
            .collect(Collectors.toMap(DailySummary::getLocalDate, Function.identity()));

        List<DayEntry> days = new ArrayList<>();
        BigDecimal totalSugar = BigDecimal.ZERO;
        BigDecimal totalAdded = BigDecimal.ZERO;
        BigDecimal totalFree = BigDecimal.ZERO;
        int unknownItems = 0;

        for (int i = 0; i < 7; i++) {
            LocalDate d = start.plusDays(i);
            DailySummary s = byDate.get(d);
            BigDecimal dayTotal = s != null ? s.getTotalSugarG() : BigDecimal.ZERO;
            BigDecimal dayAdded = s != null ? s.getAddedSugarG() : BigDecimal.ZERO;
            BigDecimal dayFree = s != null ? s.getFreeSugarG() : BigDecimal.ZERO;
            int dayUnknown = s != null ? s.getUnknownSugarItems() : 0;
            int dayCount = s != null ? s.getLoggedItemsCount() : 0;
            totalSugar = totalSugar.add(dayTotal);
            totalAdded = totalAdded.add(dayAdded);
            totalFree = totalFree.add(dayFree);
            unknownItems += dayUnknown;
            days.add(new DayEntry(d, dayTotal, dayAdded, dayFree, dayUnknown, dayCount, s != null ? s.getGuidelineMaxG() : null));
        }

        BigDecimal avgTotal = totalSugar.divide(BigDecimal.valueOf(7), 2, RoundingMode.HALF_UP);
        return ApiResponse.ok(new WeeklyReportResponse(start, end, zone.getId(), totalSugar, totalAdded, totalFree, avgTotal, unknownItems, days));
    }

    @GetMapping("/monthly")
    public ApiResponse<MonthlyReportResponse> monthly(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        UserProfile profile = profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "PROFILE_NOT_COMPLETED",
                "Complete profile onboarding to view reports."
            ));

        ZoneId zone = ageCategoryService.validateTimezone(profile.getTimezone());
        LocalDate end = LocalDate.now(zone);
        LocalDate start = end.minusDays(29);

        List<DailySummary> recorded = summaryRepository
            .findByProfileIdAndLocalDateBetweenOrderByLocalDateAsc(profile.getId(), start, end);

        BigDecimal totalSugar = BigDecimal.ZERO;
        BigDecimal totalAdded = BigDecimal.ZERO;
        int unknownItems = 0;
        int daysWithData = 0;

        for (DailySummary s : recorded) {
            if (s.getLoggedItemsCount() > 0) {
                daysWithData++;
                totalSugar = totalSugar.add(s.getTotalSugarG());
                totalAdded = totalAdded.add(s.getAddedSugarG());
                unknownItems += s.getUnknownSugarItems();
            }
        }

        // Do NOT fill missing days with zero when computing active-day average.
        BigDecimal avgOnLoggedDays = daysWithData > 0
            ? totalSugar.divide(BigDecimal.valueOf(daysWithData), 2, RoundingMode.HALF_UP)
            : null;

        return ApiResponse.ok(new MonthlyReportResponse(
            start, end, zone.getId(), daysWithData, totalSugar, totalAdded, avgOnLoggedDays, unknownItems
        ));
    }

    public record MonthlyReportResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        int daysWithRecordedData,
        BigDecimal totalSugarG,
        BigDecimal totalAddedSugarG,
        BigDecimal averageOnRecordedDaysG,
        int unknownSugarItems
    ) {}

    public record DayEntry(
        LocalDate localDate,
        BigDecimal totalSugarG,
        BigDecimal addedSugarG,
        BigDecimal freeSugarG,
        int unknownSugarItems,
        int loggedItemsCount,
        BigDecimal guidelineMaxG
    ) {}

    public record WeeklyReportResponse(
        LocalDate startDate,
        LocalDate endDate,
        String timezone,
        BigDecimal totalSugarG,
        BigDecimal totalAddedSugarG,
        BigDecimal totalFreeSugarG,
        BigDecimal averageDailyTotalSugarG,
        int unknownSugarItems,
        List<DayEntry> days
    ) {}
}
