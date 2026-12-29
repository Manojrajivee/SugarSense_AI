package com.sugarsense.tracking.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.tracking.dto.TrackingDtos.DailySummaryView;
import com.sugarsense.tracking.dto.TrackingDtos.FoodLogView;
import com.sugarsense.tracking.dto.TrackingDtos.LogFoodRequest;
import com.sugarsense.tracking.service.DailyTrackingService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/food-logs")
public class FoodLogController {

    private final DailyTrackingService trackingService;

    public FoodLogController(DailyTrackingService trackingService) {
        this.trackingService = trackingService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FoodLogView>> logFood(
        Authentication authentication,
        @Valid @RequestBody LogFoodRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(trackingService.logFood(requireUserId(authentication), request)));
    }

    @GetMapping
    public ApiResponse<List<FoodLogView>> getLogs(
        Authentication authentication,
        @RequestParam(name = "date", required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ApiResponse.ok(trackingService.getLogsForDate(requireUserId(authentication), date));
    }

    @GetMapping("/summary")
    public ApiResponse<DailySummaryView> getSummary(
        Authentication authentication,
        @RequestParam(name = "date", required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ApiResponse.ok(trackingService.getSummaryForDate(requireUserId(authentication), date));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> deleteLog(Authentication authentication, @PathVariable UUID id) {
        trackingService.deleteLog(requireUserId(authentication), id);
        return ApiResponse.ok(null);
    }

    private UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return userId;
    }
}
