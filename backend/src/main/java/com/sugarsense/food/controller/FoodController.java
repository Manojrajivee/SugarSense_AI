package com.sugarsense.food.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.food.dto.FoodDtos.BarcodeLookupRequest;
import com.sugarsense.food.dto.FoodDtos.BarcodeLookupResponse;
import com.sugarsense.food.dto.FoodDtos.CreateFoodRequest;
import com.sugarsense.food.dto.FoodDtos.FoodProductView;
import com.sugarsense.food.service.BiscuitPortionEstimator;
import com.sugarsense.food.service.BiscuitPortionEstimator.PortionCalculationRequest;
import com.sugarsense.food.service.BiscuitPortionEstimator.PortionCalculationResponse;
import com.sugarsense.food.service.FoodService;
import com.sugarsense.scanner.dto.ScanDtos.ScanHistoryItem;
import com.sugarsense.scanner.service.ScanService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/foods")
public class FoodController {

    private final FoodService foodService;
    private final BiscuitPortionEstimator portionEstimator;
    private final ScanService scanService;

    public FoodController(
        FoodService foodService,
        BiscuitPortionEstimator portionEstimator,
        ScanService scanService
    ) {
        this.foodService = foodService;
        this.portionEstimator = portionEstimator;
        this.scanService = scanService;
    }

    @PostMapping("/barcode/lookup")
    public ApiResponse<BarcodeLookupResponse> lookupBarcodePost(
        @Valid @RequestBody BarcodeLookupRequest request
    ) {
        return ApiResponse.ok(foodService.lookupByBarcode(request.barcode()));
    }

    @GetMapping("/barcode/{barcode}")
    public ApiResponse<BarcodeLookupResponse> lookupBarcode(@PathVariable String barcode) {
        return ApiResponse.ok(foodService.lookupByBarcode(barcode));
    }

    @PostMapping("/{productId}/portion-calculation")
    public ApiResponse<PortionCalculationResponse> calculatePortion(
        Authentication authentication,
        @PathVariable UUID productId,
        @Valid @RequestBody(required = false) PortionCalculationRequest request
    ) {
        UUID userId = (authentication != null && authentication.getPrincipal() instanceof UUID id) ? id : null;
        return ApiResponse.ok(portionEstimator.calculate(userId, productId, request));
    }

    @GetMapping("/recent-scans")
    public ApiResponse<List<ScanHistoryItem>> recentScans(Authentication authentication) {
        return ApiResponse.ok(scanService.getMyScanHistory(requireUserId(authentication)));
    }

    @GetMapping
    public ApiResponse<List<FoodProductView>> search(@RequestParam(name = "q", defaultValue = "") String query) {
        return ApiResponse.ok(foodService.search(query));
    }

    @GetMapping("/{id}")
    public ApiResponse<FoodProductView> getById(@PathVariable UUID id) {
        return ApiResponse.ok(foodService.getById(id));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<FoodProductView>> create(
        Authentication authentication,
        @Valid @RequestBody CreateFoodRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(foodService.createUserFood(requireUserId(authentication), request)));
    }

    private UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return userId;
    }
}
