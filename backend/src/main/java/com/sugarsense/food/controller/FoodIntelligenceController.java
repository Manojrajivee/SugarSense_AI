package com.sugarsense.food.controller;

import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.food.dto.FoodDtos.FoodProductView;
import com.sugarsense.food.entity.FoodAlternative;
import com.sugarsense.food.repository.FoodAlternativeRepository;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.food.service.FoodService;
import com.sugarsense.food.service.HiddenSugarDetector;
import com.sugarsense.food.service.HiddenSugarDetector.DetectionResult;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/foods")
public class FoodIntelligenceController {

    private final FoodService foodService;
    private final FoodProductRepository productRepository;
    private final FoodAlternativeRepository alternativeRepository;
    private final HiddenSugarDetector hiddenSugarDetector;

    public FoodIntelligenceController(
        FoodService foodService,
        FoodProductRepository productRepository,
        FoodAlternativeRepository alternativeRepository,
        HiddenSugarDetector hiddenSugarDetector
    ) {
        this.foodService = foodService;
        this.productRepository = productRepository;
        this.alternativeRepository = alternativeRepository;
        this.hiddenSugarDetector = hiddenSugarDetector;
    }

    @PostMapping("/compare")
    public ApiResponse<CompareResponse> compare(@Valid @RequestBody CompareRequest request) {
        List<FoodProductView> products = request.productIds().stream()
            .distinct()
            .map(foodService::getById)
            .toList();

        // Highlight lower sugar ONLY when every compared product has a non-null comparable value.
        boolean allHaveTotal = products.size() >= 2 && products.stream()
            .allMatch(p -> p.nutrition() != null && p.nutrition().totalSugarG() != null);
        boolean allHaveAdded = products.size() >= 2 && products.stream()
            .allMatch(p -> p.nutrition() != null && p.nutrition().addedSugarG() != null);

        UUID lowerTotalId = allHaveTotal
            ? products.stream()
                .min(Comparator.comparing(p -> p.nutrition().totalSugarG()))
                .map(FoodProductView::id).orElse(null)
            : null;
        UUID lowerAddedId = allHaveAdded
            ? products.stream()
                .min(Comparator.comparing(p -> p.nutrition().addedSugarG()))
                .map(FoodProductView::id).orElse(null)
            : null;

        String note = allHaveTotal
            ? "Values shown per nutrition basis (100 g/ml unless specified). Lower sugar does not alone define overall healthiness."
            : "One or more products have Unknown sugar values, so no winner is declared.";

        return ApiResponse.ok(new CompareResponse(products, lowerTotalId, lowerAddedId, note));
    }

    @GetMapping("/{id}/alternatives")
    public ApiResponse<List<AlternativeSuggestion>> alternatives(@PathVariable UUID id) {
        FoodProductView source = foodService.getById(id);
        BigDecimal sourceSugar = source.nutrition() != null ? source.nutrition().totalSugarG() : null;

        List<FoodAlternative> curated = alternativeRepository.findBySourceProductId(id);
        if (!curated.isEmpty()) {
            List<AlternativeSuggestion> curatedViews = curated.stream()
                .map(a -> new AlternativeSuggestion(
                    foodService.getById(a.getAlternativeProductId()),
                    a.getReasonCode(),
                    a.getNotes() != null ? a.getNotes() : "Curated lower-sugar option in this category."
                ))
                .toList();
            return ApiResponse.ok(curatedViews);
        }

        if (sourceSugar == null) {
            return ApiResponse.ok(List.of());
        }

        List<AlternativeSuggestion> lowerSugar = productRepository.findAll().stream()
            .filter(p -> !p.getId().equals(id))
            .filter(p -> source.category() == null || source.category().equalsIgnoreCase(p.getCategory()))
            .map(p -> foodService.getById(p.getId()))
            .filter(v -> v.nutrition() != null && v.nutrition().totalSugarG() != null)
            .filter(v -> v.nutrition().totalSugarG().compareTo(sourceSugar) < 0)
            .sorted(Comparator.comparing(v -> v.nutrition().totalSugarG()))
            .limit(5)
            .map(v -> new AlternativeSuggestion(
                v,
                "LOWER_TOTAL_SUGAR",
                "Lower known total sugar per basis; compare full nutrition facts before choosing."
            ))
            .toList();

        return ApiResponse.ok(lowerSugar);
    }

    @PostMapping("/detect-hidden-sugars")
    public ApiResponse<DetectionResult> detectHiddenSugars(@Valid @RequestBody IngredientRequest request) {
        return ApiResponse.ok(hiddenSugarDetector.detect(request.ingredients()));
    }

    public record CompareRequest(@Size(min = 2, max = 4, message = "Compare 2 to 4 products") List<UUID> productIds) {}
    public record CompareResponse(
        List<FoodProductView> products,
        UUID lowerTotalSugarProductId,
        UUID lowerAddedSugarProductId,
        String comparisonNote
    ) {}
    public record AlternativeSuggestion(FoodProductView product, String reasonCode, String explanation) {}
    public record IngredientRequest(@NotBlank @Size(max = 5000) String ingredients) {}
}
