package com.sugarsense.food.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.food.dto.FoodDtos.BarcodeLookupResponse;
import com.sugarsense.food.dto.FoodDtos.CreateFoodRequest;
import com.sugarsense.food.dto.FoodDtos.FoodProductView;
import com.sugarsense.food.dto.FoodDtos.NutritionView;
import com.sugarsense.food.entity.FoodProduct;
import com.sugarsense.food.entity.NutritionFact;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.food.repository.NutritionFactRepository;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsClient;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult.OpenFoodFactsProduct;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FoodService {

    private final FoodProductRepository productRepository;
    private final NutritionFactRepository nutritionRepository;
    private final OpenFoodFactsClient openFoodFactsClient;

    public FoodService(
        FoodProductRepository productRepository,
        NutritionFactRepository nutritionRepository,
        OpenFoodFactsClient openFoodFactsClient
    ) {
        this.productRepository = productRepository;
        this.nutritionRepository = nutritionRepository;
        this.openFoodFactsClient = openFoodFactsClient;
    }

    @Transactional
    public BarcodeLookupResponse lookupByBarcode(String rawBarcode) {
        String barcode = normalizeBarcode(rawBarcode);

        // 1. Check SugarSense AI PostgreSQL catalog first.
        var existing = productRepository.findByBarcode(barcode);
        if (existing.isPresent()) {
            FoodProductView view = toProductView(existing.get());
            String status = view.needsUserConfirmation() ? "NEEDS_USER_CONFIRMATION" : "VERIFIED";
            String msg = "OPEN_FOOD_FACTS".equals(view.dataSource())
                ? "Loaded from cached Open Food Facts community data (not FSSAI-verified). Compare against the packet label when possible."
                : "Loaded from SugarSense catalog.";
            return new BarcodeLookupResponse(status, msg, view, false);
        }

        // 2. Only call external API for valid numeric retail barcodes WITH verified GS1 checksum.
        if (!isRetailNumericBarcode(barcode)) {
            return new BarcodeLookupResponse(
                "NOT_FOUND",
                "We couldn't find this product in our available databases.",
                null,
                false
            );
        }
        var checksum = BarcodeValidator.validateRetailBarcode(barcode);
        if (!checksum.valid()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_BARCODE",
                "Invalid barcode. Check the product barcode and retry."
            );
        }

        // 3. Fallback to official Open Food Facts API v2 (graceful failure per Critical Test #10).
        OpenFoodFactsLookupResult offResult = openFoodFactsClient.lookupBarcode(barcode);
        if (offResult.status() == OpenFoodFactsLookupResult.Status.EXTERNAL_ERROR) {
            return new BarcodeLookupResponse(
                "EXTERNAL_ERROR",
                "External food database is temporarily unavailable. You can scan the nutrition label or enter details manually.",
                null,
                false
            );
        }
        if (offResult.status() == OpenFoodFactsLookupResult.Status.NOT_FOUND || offResult.product() == null) {
            return new BarcodeLookupResponse(
                "NOT_FOUND",
                "We couldn't find this product in our available databases.",
                null,
                false
            );
        }

        OpenFoodFactsProduct ext = offResult.product();
        FoodProduct product = new FoodProduct();
        product.setBarcode(barcode);
        product.setProductName(ext.productName());
        product.setBrand(ext.brand());
        product.setCategory(ext.category());
        product.setCountryCode(ext.countryCode());
        product.setImageUrl(ext.imageUrl());
        product.setIngredientsText(ext.ingredientsText());
        product.setNetWeightG(ext.netWeightG());
        product.setNetWeightUnit(ext.netWeightUnit());
        product.setSourceUrl(ext.sourceUrl());
        product.setRetrievedAt(ext.retrievedAt());
        product.setDataSource("OPEN_FOOD_FACTS");
        // Honors V2 CHECK constraint while UI clearly shows it is external community data, NOT FSSAI-verified.
        product.setVerificationStatus("TRUSTED_DB");
        FoodProduct savedProduct = productRepository.save(product);

        NutritionFact nf = new NutritionFact();
        nf.setProductId(savedProduct.getId());
        nf.setBasisQuantity(new BigDecimal("100.000"));
        nf.setBasisUnit("g");
        nf.setServingSize(ext.servingSize());
        nf.setServingUnit(ext.servingUnit());
        nf.setEnergyKcal(ext.energyKcal100());
        nf.setTotalSugarG(ext.totalSugarG100());
        nf.setAddedSugarG(validateSubset(ext.addedSugarG100(), ext.totalSugarG100()));
        nf.setFreeSugarG(validateSubset(ext.freeSugarG100(), ext.totalSugarG100()));
        nf.setProteinG(ext.proteinG100());
        nf.setCarbohydratesG(ext.carbohydratesG100());
        nf.setFatG(ext.fatG100());
        nf.setSaturatedFatG(ext.saturatedFatG100());
        nf.setSodiumMg(ext.sodiumMg100());
        nf.setDataSource("OPEN_FOOD_FACTS");
        nf.setVerificationStatus("TRUSTED_DB");
        nf.setActive(true);
        NutritionFact savedNf = nutritionRepository.save(nf);

        FoodProductView view = buildProductView(savedProduct, savedNf);
        String status = view.needsUserConfirmation() ? "NEEDS_USER_CONFIRMATION" : "VERIFIED";
        return new BarcodeLookupResponse(
            status,
            "Imported from Open Food Facts community database (not FSSAI-verified). Missing values remain Unknown.",
            view,
            false
        );
    }

    @Transactional(readOnly = true)
    public List<FoodProductView> search(String query) {
        if (query == null || query.trim().length() < 2) {
            return List.of();
        }
        return productRepository
            .findTop20ByProductNameContainingIgnoreCaseOrderByProductNameAsc(query.trim())
            .stream()
            .map(this::toProductView)
            .toList();
    }

    @Transactional(readOnly = true)
    public FoodProductView getById(UUID productId) {
        FoodProduct product = productRepository.findById(productId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "FOOD_NOT_FOUND", "Food product not found."));
        return toProductView(product);
    }

    @Transactional
    public FoodProductView createUserFood(UUID userId, CreateFoodRequest request) {
        validateSugarPlausibility(request.totalSugarG(), request.addedSugarG(), request.freeSugarG());

        String barcode = (request.barcode() == null || request.barcode().isBlank())
            ? null
            : normalizeBarcode(request.barcode());

        if (barcode != null && productRepository.findByBarcode(barcode).isPresent()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "BARCODE_ALREADY_EXISTS",
                "A product with this barcode already exists."
            );
        }

        FoodProduct product = new FoodProduct();
        product.setBarcode(barcode);
        product.setProductName(request.productName().trim());
        product.setBrand(blankToNull(request.brand()));
        product.setCategory(blankToNull(request.category()));
        product.setCountryCode(blankToNull(request.countryCode()));
        product.setDataSource("USER_SUBMITTED");
        product.setVerificationStatus("USER_CORRECTED");
        FoodProduct savedProduct = productRepository.save(product);

        NutritionFact nf = new NutritionFact();
        nf.setProductId(savedProduct.getId());
        nf.setBasisQuantity(request.basisQuantity() != null ? request.basisQuantity() : new BigDecimal("100.000"));
        nf.setBasisUnit(request.basisUnit() != null && !request.basisUnit().isBlank() ? request.basisUnit().trim() : "g");
        nf.setServingSize(request.servingSize());
        nf.setServingUnit(blankToNull(request.servingUnit()));
        nf.setEnergyKcal(request.energyKcal());
        nf.setTotalSugarG(request.totalSugarG());
        nf.setAddedSugarG(request.addedSugarG());
        nf.setFreeSugarG(request.freeSugarG());
        nf.setProteinG(request.proteinG());
        nf.setCarbohydratesG(request.carbohydratesG());
        nf.setFatG(request.fatG());
        nf.setDataSource("USER_SUBMITTED");
        nf.setVerificationStatus("USER_CORRECTED");
        nf.setSubmittedByUser(userId);
        nf.setActive(true);
        NutritionFact savedNf = nutritionRepository.save(nf);

        return buildProductView(savedProduct, savedNf);
    }

    private void validateSugarPlausibility(BigDecimal total, BigDecimal added, BigDecimal free) {
        if (total != null && added != null && added.compareTo(total) > 0) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_SUGAR_VALUES",
                "Added sugar cannot exceed total sugar."
            );
        }
        if (total != null && free != null && free.compareTo(total) > 0) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_SUGAR_VALUES",
                "Free sugar cannot exceed total sugar."
            );
        }
    }

    private BigDecimal validateSubset(BigDecimal subset, BigDecimal total) {
        if (subset == null) return null;
        if (total != null && subset.compareTo(total) > 0) {
            return null;
        }
        return subset;
    }

    private FoodProductView toProductView(FoodProduct product) {
        NutritionFact nf = nutritionRepository
            .findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(product.getId())
            .orElse(null);
        return buildProductView(product, nf);
    }

    private FoodProductView buildProductView(FoodProduct p, NutritionFact nf) {
        NutritionView nutritionView = null;
        boolean needsConfirmation = true;

        if (nf != null) {
            boolean hasUnknownSugar = nf.getAddedSugarG() == null && nf.getFreeSugarG() == null;
            nutritionView = new NutritionView(
                nf.getId(),
                nf.getBasisQuantity(),
                nf.getBasisUnit(),
                nf.getServingSize(),
                nf.getServingUnit(),
                nf.getEnergyKcal(),
                nf.getTotalSugarG(),
                nf.getAddedSugarG(),
                nf.getFreeSugarG(),
                nf.getProteinG(),
                nf.getCarbohydratesG(),
                nf.getFatG(),
                nf.getSaturatedFatG(),
                nf.getTransFatG(),
                nf.getSodiumMg(),
                nf.getPrintedAddedSugarRdaPct(),
                nf.getDataSource(),
                nf.getVerificationStatus(),
                hasUnknownSugar
            );
            needsConfirmation = hasUnknownSugar
                || nf.getTotalSugarG() == null
                || "USER_CORRECTED".equals(nf.getVerificationStatus())
                || "UNVERIFIED".equals(nf.getVerificationStatus());
        }

        return new FoodProductView(
            p.getId(),
            p.getBarcode(),
            p.getProductName(),
            p.getBrand(),
            p.getCategory(),
            p.getCountryCode(),
            p.getImageUrl(),
            p.getIngredientsText(),
            p.getNetWeightG(),
            p.getNetWeightUnit(),
            p.getPieceWeightG(),
            p.getPieceCount(),
            p.getServingsPerPackage(),
            p.getServingsApproximate(),
            p.getSourceUrl(),
            p.getRetrievedAt(),
            p.getDataSource(),
            p.getVerificationStatus(),
            nutritionView,
            needsConfirmation
        );
    }

    private String normalizeBarcode(String raw) {
        String cleaned = raw == null ? "" : raw.trim().replaceAll("\\s+", "");
        if (!cleaned.matches("^[0-9A-Za-z-]{4,100}$")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_BARCODE", "Enter a valid barcode.");
        }
        return cleaned;
    }

    private boolean isRetailNumericBarcode(String barcode) {
        return barcode.matches("^(\\d{8}|\\d{12}|\\d{13}|\\d{14})$");
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
