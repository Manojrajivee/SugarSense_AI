package com.sugarsense.integration.ai;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.integration.ai.AiExplanationService.ExplanationResponse;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/explanations")
public class ExplanationController {

    private final AiExplanationService explanationService;

    public ExplanationController(AiExplanationService explanationService) {
        this.explanationService = explanationService;
    }

    @GetMapping("/daily")
    public ApiResponse<ExplanationResponse> explainDaily(
        Authentication authentication,
        @RequestParam(name = "date", required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
        @RequestParam(name = "lang", defaultValue = "en") String lang
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return ApiResponse.ok(explanationService.explainDailySummary(userId, date, lang));
    }
}
