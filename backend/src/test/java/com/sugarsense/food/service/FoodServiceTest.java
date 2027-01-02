package com.sugarsense.food.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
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
import java.time.Instant;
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
        when(productRepo.findByBarcode("8901234567890")).thenReturn(Optional.empty());
        when(offClient.lookupBarcode("8901234567890"))
            .thenReturn(new OpenFoodFactsLookupResult(OpenFoodFactsLookupResult.Status.EXTERNAL_ERROR, null));

        BarcodeLookupResponse res = foodService.lookupByBarcode("8901234567890");
        assertEquals("EXTERNAL_ERROR", res.resolutionStatus());
        assertNull(res.product());
        assertFalse(res.autoLogged());
    }

    @Test
    void notFoundReturnsExactHonestMessage() {
        when(productRepo.findByBarcode("5901234123457")).thenReturn(Optional.empty());
        when(offClient.lookupBarcode("5901234123457"))
            .thenReturn(new OpenFoodFactsLookupResult(OpenFoodFactsLookupResult.Status.NOT_FOUND, null));

        BarcodeLookupResponse res = foodService.lookupByBarcode("5901234123457");
        assertEquals("NOT_FOUND", res.resolutionStatus());
        assertEquals("We couldn't find this product in our available databases.", res.message());
        assertNull(res.product());
        assertFalse(res.autoLogged());
    }

    @Test
    void invalidChecksumRejectedBeforeCallingExternalApi() {
        when(productRepo.findByBarcode("3017620422004")).thenReturn(Optional.empty());
        ApiException ex = assertThrows(ApiException.class, () -> foodService.lookupByBarcode("3017620422004"));
        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatus());
        assertEquals("INVALID_BARCODE", ex.getCode());
        verify(offClient, never()).lookupBarcode(any());
    }

    @Test
    void missingAddedSugarRemainsNullAndPreservesProvenance() {
        Instant retrieved = Instant.now();
        when(productRepo.findByBarcode("8901058852424")).thenReturn(Optional.empty());
        when(offClient.lookupBarcode("8901058852424")).thenReturn(
            new OpenFoodFactsLookupResult(
                OpenFoodFactsLookupResult.Status.FOUND,
                new OpenFoodFactsProduct(
                    "8901058852424", "Sample Biscuit", "BrandX", "Biscuits", "IN",
                    "https://images.openfoodfacts.org/sample.jpg",
                    "Wheat flour, sugar, palm oil",
                    new BigDecimal("100.000"), "g",
                    new BigDecimal("30.000"), "g",
                    new BigDecimal("480"),
                    new BigDecimal("22.5"), null, null,
                    new BigDecimal("6.0"), new BigDecimal("68.0"), new BigDecimal("19.0"),
                    new BigDecimal("9.5"), new BigDecimal("320.0"),
                    "https://world.openfoodfacts.org/product/8901058852424",
                    retrieved
                )
            )
        );

        BarcodeLookupResponse res = foodService.lookupByBarcode("8901058852424");
        assertFalse(res.autoLogged());
        assertEquals("NEEDS_USER_CONFIRMATION", res.resolutionStatus());
        assertNotNull(res.product());
        assertEquals("OPEN_FOOD_FACTS", res.product().dataSource());
        assertEquals("https://world.openfoodfacts.org/product/8901058852424", res.product().sourceUrl());
        assertEquals(retrieved, res.product().retrievedAt());
        assertEquals(new BigDecimal("100.000"), res.product().netWeightG());
        assertEquals(new BigDecimal("9.5"), res.product().nutrition().saturatedFatG());
        assertEquals(new BigDecimal("320.0"), res.product().nutrition().sodiumMg());
        assertEquals(new BigDecimal("22.5"), res.product().nutrition().totalSugarG());
        assertNull(res.product().nutrition().addedSugarG());
        assertNull(res.product().nutrition().freeSugarG());
        assertTrue(res.product().nutrition().hasUnknownSugar());
    }

    @Test
    void nonRetailBarcodeDoesNotHitExternalApi() {
        when(productRepo.findByBarcode("LOCAL1")).thenReturn(Optional.empty());
        BarcodeLookupResponse res = foodService.lookupByBarcode("LOCAL1");
        assertEquals("NOT_FOUND", res.resolutionStatus());
        verify(offClient, never()).lookupBarcode(any());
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
