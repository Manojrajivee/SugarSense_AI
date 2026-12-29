package com.sugarsense.food.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.food.dto.FoodDtos.BarcodeLookupResponse;
import com.sugarsense.food.dto.FoodDtos.CreateFoodRequest;
import com.sugarsense.food.dto.FoodDtos.FoodProductView;
import com.sugarsense.food.service.FoodService;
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

    public FoodController(FoodService foodService) {
        this.foodService = foodService;
    }

    @GetMapping("/barcode/{barcode}")
    public ApiResponse<BarcodeLookupResponse> lookupBarcode(@PathVariable String barcode) {
        return ApiResponse.ok(foodService.lookupByBarcode(barcode));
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
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(foodService.createUserFood(userId, request)));
    }
}
