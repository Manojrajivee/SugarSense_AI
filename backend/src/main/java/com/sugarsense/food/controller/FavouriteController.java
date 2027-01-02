package com.sugarsense.food.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.food.dto.FoodDtos.FoodProductView;
import com.sugarsense.food.entity.UserFavourite;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.food.repository.UserFavouriteRepository;
import com.sugarsense.food.service.FoodService;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/favourites")
public class FavouriteController {

    private final UserFavouriteRepository favouriteRepository;
    private final FoodProductRepository productRepository;
    private final FoodService foodService;
    private final UserProfileRepository profileRepository;

    public FavouriteController(
        UserFavouriteRepository favouriteRepository,
        FoodProductRepository productRepository,
        FoodService foodService,
        UserProfileRepository profileRepository
    ) {
        this.favouriteRepository = favouriteRepository;
        this.productRepository = productRepository;
        this.foodService = foodService;
        this.profileRepository = profileRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<List<FoodProductView>> list(Authentication authentication) {
        UserProfile profile = requireProfile(authentication);
        List<FoodProductView> views = favouriteRepository.findTop30ByProfileIdOrderByCreatedAtDesc(profile.getId())
            .stream()
            .filter(f -> productRepository.existsById(f.getProductId()))
            .map(f -> foodService.getById(f.getProductId()))
            .toList();
        return ApiResponse.ok(views);
    }

    @PostMapping("/{productId}")
    @Transactional
    public ApiResponse<Map<String, Object>> add(Authentication authentication, @PathVariable UUID productId) {
        UserProfile profile = requireProfile(authentication);
        if (!productRepository.existsById(productId)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "FOOD_NOT_FOUND", "Food product not found.");
        }
        favouriteRepository.findByProfileIdAndProductId(profile.getId(), productId).orElseGet(() -> {
            UserFavourite fav = new UserFavourite();
            fav.setProfileId(profile.getId());
            fav.setProductId(productId);
            return favouriteRepository.save(fav);
        });
        return ApiResponse.ok(Map.of("productId", productId, "saved", true));
    }

    @DeleteMapping("/{productId}")
    @Transactional
    public ApiResponse<Map<String, Object>> remove(Authentication authentication, @PathVariable UUID productId) {
        UserProfile profile = requireProfile(authentication);
        favouriteRepository.findByProfileIdAndProductId(profile.getId(), productId)
            .ifPresent(favouriteRepository::delete);
        return ApiResponse.ok(Map.of("productId", productId, "saved", false));
    }

    private UserProfile requireProfile(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PROFILE_NOT_COMPLETED", "Complete onboarding first."));
    }
}
