package com.sugarsense.nutrition.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatePortionRequest;
import com.sugarsense.nutrition.dto.NutritionDtos.CalculatedNutritionResult;
import com.sugarsense.nutrition.service.SugarCalculationEngine;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/nutrition")
public class NutritionController {

    private final SugarCalculationEngine calculationEngine;

    public NutritionController(SugarCalculationEngine calculationEngine) {
        this.calculationEngine = calculationEngine;
    }

    @PostMapping("/calculate")
    public ApiResponse<CalculatedNutritionResult> calculate(
        Authentication authentication,
        @Valid @RequestBody CalculatePortionRequest request
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return ApiResponse.ok(calculationEngine.calculateForUser(userId, request));
    }
}
