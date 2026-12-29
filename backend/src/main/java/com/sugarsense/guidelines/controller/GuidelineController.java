package com.sugarsense.guidelines.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.guidelines.dto.GuidelineDtos.GuidelineCatalogItem;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.service.GuidelineEngine;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/guidelines")
public class GuidelineController {

    private final GuidelineEngine guidelineEngine;

    public GuidelineController(GuidelineEngine guidelineEngine) {
        this.guidelineEngine = guidelineEngine;
    }

    @GetMapping
    public ApiResponse<List<GuidelineCatalogItem>> listActive() {
        return ApiResponse.ok(guidelineEngine.getActiveCatalog());
    }

    @GetMapping("/me")
    public ApiResponse<ResolvedGuidelineReference> resolveMine(
        Authentication authentication,
        @RequestParam(name = "energyKcal", required = false) BigDecimal energyKcal
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        if (energyKcal != null && energyKcal.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ENERGY", "Energy kcal must be positive.");
        }
        return ApiResponse.ok(guidelineEngine.resolveForUser(userId, energyKcal));
    }
}
