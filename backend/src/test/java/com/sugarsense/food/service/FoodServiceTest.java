package com.sugarsense.food.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.food.dto.FoodDtos.BarcodeLookupResponse;
import com.sugarsense.food.dto.FoodDtos.CreateFoodRequest;
import com.sugarsense.food.entity.FoodProduct;
import com.sugarsense.food.entity.NutritionFact;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.food.repository.NutritionFactRepository;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsClient;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult.OpenFoodFactsProduct;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class FoodServiceTest {

    private FoodProductRepository productRepo;
    private NutritionFactRepository nutritionRepo;
    private OpenFoodFactsClient offClient;
    private FoodService foodService;

    @BeforeEach
    void setUp() {
        productRepo = mock(FoodProductRepository.class);
        nutritionRepo = mock(NutritionFactRepository.class);
        offClient = mock(OpenFoodFactsClient.class);

        when(productRepo.save(any(FoodProduct.class))).thenAnswer(inv -> {
            FoodProduct p = inv.getArgument(0);
            if (p.getId() == null) p.setId(UUID.randomUUID());
            return p;
        });
        when(nutritionRepo.save(any(NutritionFact.class))).thenAnswer(inv -> {
            NutritionFact nf = inv.getArgument(0);
            if (nf.getId() == null) nf.setId(UUID.randomUUID());
            return nf;
        });

        foodService = new FoodService(productRepo, nutritionRepo, offClient);
    }

    @Test
    void externalApiFailureReturnsGracefulFallback() {
        // Critical Test #10: failed external API must not crash the app.
        when(productRepo.findByBarcode("8901234567890")).thenReturn(Optional.empty());
        when(offClient.lookupBarcode("8901234567890"))
            .thenReturn(new OpenFoodFactsLookupResult(OpenFoodFactsLookupResult.Status.EXTERNAL_ERROR, null));

        BarcodeLookupResponse res = foodService.lookupByBarcode("8901234567890");
        assertEquals("EXTERNAL_ERROR", res.resolutionStatus());
        assertNull(res.product());
        assertFalse(res.autoLogged());
    }

    @Test
    void missingAddedSugarRemainsNullAndFlagsConfirmation() {
        // Critical Tests #3 and #4: scan never auto-logs, missing added sugar stays null.
        when(productRepo.findByBarcode("8901058852421")).thenReturn(Optional.empty());
        when(offClient.lookupBarcode("8901058852421")).thenReturn(
            new OpenFoodFactsLookupResult(
                OpenFoodFactsLookupResult.Status.FOUND,
                new OpenFoodFactsProduct(
                    "8901058852421", "Sample Biscuit", "BrandX", "Biscuits", "IN",
                    new BigDecimal("30"), "g", new BigDecimal("480"),
                    new BigDecimal("22.5"), null, null,
                    new BigDecimal("6.0"), new BigDecimal("68.0"), new BigDecimal("19.0")
                )
            )
        );

        BarcodeLookupResponse res = foodService.lookupByBarcode("8901058852421");
        assertFalse(res.autoLogged());
        assertEquals("NEEDS_USER_CONFIRMATION", res.resolutionStatus());
        assertNotNull(res.product());
        assertEquals(new BigDecimal("22.5"), res.product().nutrition().totalSugarG());
        assertNull(res.product().nutrition().addedSugarG());
        assertNull(res.product().nutrition().freeSugarG());
        assertTrue(res.product().nutrition().hasUnknownSugar());
    }

    @Test
    void rejectsAddedSugarGreaterThanTotalSugar() {
        CreateFoodRequest bad = new CreateFoodRequest(
            null, "Sweet Drink", "BrandY", null, "IN",
            new BigDecimal("100"), "ml", null, null,
            new BigDecimal("90"), new BigDecimal("10.0"), new BigDecimal("12.0"), null,
            null, null, null
        );

        ApiException ex = assertThrows(ApiException.class, () -> foodService.createUserFood(UUID.randomUUID(), bad));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
    }
}
