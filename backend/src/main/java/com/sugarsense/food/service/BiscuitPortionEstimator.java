package com.sugarsense.food.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.food.entity.FoodProduct;
import com.sugarsense.food.entity.NutritionFact;
import com.sugarsense.food.repository.FoodProductRepository;
import com.sugarsense.food.repository.NutritionFactRepository;
import com.sugarsense.guidelines.dto.GuidelineDtos.ResolvedGuidelineReference;
import com.sugarsense.guidelines.service.GuidelineEngine;
import com.sugarsense.tracking.entity.DailySummary;
import com.sugarsense.tracking.repository.DailySummaryRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import com.sugarsense.user.service.AgeCategoryService;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Authoritative Java BigDecimal Portion Intelligence Engine ("Know Your Portion").
 *
 * Rules:
 * - Never invent nutrition values, piece weights, serving sizes, or FSSAI daily limits.
 * - NULL stays null (Unknown) — never treated as 0.
 * - Distinguish manufacturer declared servings, WHO free-sugar guidance, FSSAI labeling,
 *   printed %RDA, and total vs added vs free sugars.
 * - Never apply adult 2000 kcal references to children.
 */
@Service
public class BiscuitPortionEstimator {

    private static final BigDecimal ONE_HUNDRED = new BigDecimal("100");

    private final FoodProductRepository productRepository;
    private final NutritionFactRepository nutritionRepository;
    private final UserProfileRepository profileRepository;
    private final DailySummaryRepository summaryRepository;
    private final GuidelineEngine guidelineEngine;
    private final AgeCategoryService ageCategoryService;

    public BiscuitPortionEstimator(
        FoodProductRepository productRepository,
        NutritionFactRepository nutritionRepository,
        UserProfileRepository profileRepository,
        DailySummaryRepository summaryRepository,
        GuidelineEngine guidelineEngine,
        AgeCategoryService ageCategoryService
    ) {
        this.productRepository = productRepository;
        this.nutritionRepository = nutritionRepository;
        this.profileRepository = profileRepository;
        this.summaryRepository = summaryRepository;
        this.guidelineEngine = guidelineEngine;
        this.ageCategoryService = ageCategoryService;
    }

    @Transactional(readOnly = true)
    public PortionCalculationResponse calculate(UUID userId, UUID productId, PortionCalculationRequest request) {
        FoodProduct product = productRepository.findById(productId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "FOOD_NOT_FOUND", "Food product not found."));
        NutritionFact nf = nutritionRepository
            .findTopByProductIdAndActiveTrueOrderByCreatedAtDesc(productId)
            .orElse(null);

        String categoryType = classifyCategory(product.getProductName(), product.getCategory());
        int selectedCount = (request != null && request.biscuitCount() != null && request.biscuitCount() > 0)
            ? request.biscuitCount()
            : 1;
        BigDecimal selectedServings = (request != null && request.selectedServings() != null && request.selectedServings().compareTo(BigDecimal.ZERO) > 0)
            ? request.selectedServings()
            : BigDecimal.ONE;

        List<String> warnings = new ArrayList<>();
        if (nf == null) {
            warnings.add("No nutrition facts are available for this product. Calculations cannot be performed.");
        }

        PieceWeightResolution weight = resolvePieceWeight(product, request);
        if ("ESTIMATED_FROM_NET_WEIGHT".equals(weight.source())
            || "USER_ESTIMATED_FROM_NET_WEIGHT".equals(weight.source())) {
            warnings.add("Weight per piece is estimated by dividing net packet weight by piece count.");
        }

        NutritionSnapshot per100 = (nf != null) ? normalizeTo100(nf) : null;
        NutritionSnapshot perBiscuit = (per100 != null && weight.weightG() != null)
            ? scaleFrom100(per100, weight.weightG(), null)
            : null;
        NutritionSnapshot perServing = (per100 != null && nf != null && nf.getServingSize() != null)
            ? scaleFrom100(per100, nf.getServingSize(), nf.getPrintedAddedSugarRdaPct())
            : null;
        NutritionSnapshot forSelectedPieces = (perBiscuit != null)
            ? scaleFrom100(per100, weight.weightG().multiply(BigDecimal.valueOf(selectedCount)), null)
            : null;

        // Serving-based portion snapshot (supports Half 0.5, 1, 2, 3, or custom servings).
        NutritionSnapshot forSelectedServings = null;
        if (per100 != null && nf != null && nf.getServingSize() != null) {
            BigDecimal gramsForServings = nf.getServingSize().multiply(selectedServings);
            BigDecimal scaledRda = (nf.getPrintedAddedSugarRdaPct() != null)
                ? nf.getPrintedAddedSugarRdaPct().multiply(selectedServings).setScale(2, RoundingMode.HALF_UP)
                : null;
            forSelectedServings = scaleFrom100(per100, gramsForServings, scaledRda);
        }

        // Whole-pack analysis (preserves approximate serving count uncertainty).
        BigDecimal effectiveNetWeight = (request != null && request.netWeightG() != null && request.netWeightG().compareTo(BigDecimal.ZERO) > 0)
            ? request.netWeightG()
            : product.getNetWeightG();
        BigDecimal servingsInPack = product.getServingsPerPackage();
        boolean servingsApprox = Boolean.TRUE.equals(product.getServingsApproximate());
        if (servingsInPack == null && effectiveNetWeight != null && nf != null && nf.getServingSize() != null
            && nf.getServingSize().compareTo(BigDecimal.ZERO) > 0) {
            servingsInPack = effectiveNetWeight.divide(nf.getServingSize(), 1, RoundingMode.HALF_UP);
            servingsApprox = true;
        }
        NutritionSnapshot wholePack = null;
        if (per100 != null && effectiveNetWeight != null && effectiveNetWeight.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal packRda = (nf != null && nf.getPrintedAddedSugarRdaPct() != null && servingsInPack != null)
                ? nf.getPrintedAddedSugarRdaPct().multiply(servingsInPack).setScale(2, RoundingMode.HALF_UP)
                : null;
            wholePack = scaleFrom100(per100, effectiveNetWeight, packRda);
        }

        BigDecimal biscuitsPerServing = null;
        if (nf != null && nf.getServingSize() != null && weight.weightG() != null
            && weight.weightG().compareTo(BigDecimal.ZERO) > 0) {
            biscuitsPerServing = nf.getServingSize().divide(weight.weightG(), 1, RoundingMode.HALF_UP);
        }

        if (nf != null) {
            if (nf.getTotalSugarG() == null) {
                warnings.add("Total sugars are Unknown in the available product record.");
            }
            if (nf.getAddedSugarG() == null) {
                warnings.add("Added sugars are not declared (kept as Unknown, never assumed to be 0 g).");
            }
            if (nf.getFreeSugarG() == null) {
                warnings.add("Free sugars cannot be established from the available label data (WHO comparison requires verified free sugars).");
            }
            if (nf.getServingSize() == null) {
                warnings.add("Manufacturer serving size is not available; calculations are shown per 100 g/ml only.");
            }
        }
        if (weight.weightG() == null) {
            warnings.add("Piece weight is not available. Enter the weight of one piece or packet net weight and piece count to calculate per-biscuit nutrition.");
        }

        NutritionSnapshot contextBasis = (forSelectedServings != null) ? forSelectedServings : forSelectedPieces;
        DailyContext dailyContext = buildDailyContext(userId, contextBasis);

        // Plain-language evidence-based explanation engine (Know Your Portion Section 6).
        List<String> explanation = new ArrayList<>();
        if (nf != null && nf.getServingSize() != null) {
            String unit = nf.getServingUnit() != null ? nf.getServingUnit() : "g";
            explanation.add(
                "One declared serving of this product is " + nf.getServingSize().stripTrailingZeros().toPlainString() + " " + unit + "."
            );
        }
        if (servingsInPack != null) {
            String approxWord = servingsApprox ? "approximately " : "";
            explanation.add(
                "Eating the entire packet means consuming " + approxWord
                    + servingsInPack.stripTrailingZeros().toPlainString() + " declared servings."
            );
        }
        if (nf != null && nf.getPrintedAddedSugarRdaPct() != null) {
            explanation.add(
                "According to the package label, one serving contributes "
                    + nf.getPrintedAddedSugarRdaPct().stripTrailingZeros().toPlainString()
                    + "% of its stated added-sugar RDA reference (not a personalized medical allowance)."
            );
        }
        if (forSelectedServings != null && forSelectedServings.totalSugarG() != null) {
            explanation.add(
                "Selected " + selectedServings.stripTrailingZeros().toPlainString() + " serving(s) (~"
                    + forSelectedServings.weightG().stripTrailingZeros().toPlainString() + " g) contains "
                    + forSelectedServings.totalSugarG().setScale(2, RoundingMode.HALF_UP) + " g total sugar."
            );
        }
        explanation.add("Choosing a smaller quantity reduces the amount of sugar and energy consumed from this product.");
        explanation.add("A manufacturer-declared serving size is NOT a daily consumption recommendation.");
        explanation.add("WHO free-sugar recommendations, FSSAI added-sugar labeling, and total sugars measure different concepts and must not be substituted for one another.");

        String status = (weight.weightG() == null && forSelectedServings == null)
            ? "PIECE_WEIGHT_REQUIRED"
            : (weight.weightG() == null ? "PIECE_WEIGHT_REQUIRED" : "CALCULATED");

        return new PortionCalculationResponse(
            status,
            productId,
            product.getProductName(),
            categoryType,
            weight.weightG(),
            weight.source(),
            weight.estimated(),
            selectedCount,
            selectedServings,
            nf != null ? nf.getServingSize() : null,
            nf != null ? nf.getServingUnit() : null,
            effectiveNetWeight,
            servingsInPack,
            servingsApprox,
            biscuitsPerServing,
            per100,
            perBiscuit,
            perServing,
            forSelectedPieces,
            forSelectedServings,
            wholePack,
            dailyContext,
            warnings,
            explanation,
            false
        );
    }

    public String classifyCategory(String productName, String category) {
        String text = ((productName == null ? "" : productName) + " " + (category == null ? "" : category))
            .toLowerCase(Locale.ROOT);
        if (text.contains("cream biscuit") || text.contains("sandwich biscuit") || text.contains("bourbon") || text.contains("oreo")) {
            return "CREAM_BISCUIT";
        }
        if (text.contains("wafer")) return "WAFER";
        if (text.contains("cracker")) return "CRACKER";
        if (text.contains("cookie")) return "COOKIE";
        if (text.contains("biscuit") || text.contains("marie") || text.contains("digestive") || text.contains("rusk")) {
            return "BISCUIT";
        }
        return "OTHER_PACKAGED_SNACK";
    }

    private PieceWeightResolution resolvePieceWeight(FoodProduct product, PortionCalculationRequest request) {
        if (product.getPieceWeightG() != null && product.getPieceWeightG().compareTo(BigDecimal.ZERO) > 0) {
            return new PieceWeightResolution(product.getPieceWeightG().setScale(3, RoundingMode.HALF_UP), "MANUFACTURER_DECLARED", false);
        }
        if (product.getNetWeightG() != null && product.getPieceCount() != null && product.getPieceCount() > 0) {
            BigDecimal est = product.getNetWeightG().divide(BigDecimal.valueOf(product.getPieceCount()), 3, RoundingMode.HALF_UP);
            return new PieceWeightResolution(est, "ESTIMATED_FROM_NET_WEIGHT", true);
        }
        if (request != null && request.pieceWeightG() != null && request.pieceWeightG().compareTo(BigDecimal.ZERO) > 0) {
            return new PieceWeightResolution(request.pieceWeightG().setScale(3, RoundingMode.HALF_UP), "USER_CONFIRMED_PIECE_WEIGHT", false);
        }
        BigDecimal netW = (request != null && request.netWeightG() != null && request.netWeightG().compareTo(BigDecimal.ZERO) > 0)
            ? request.netWeightG()
            : product.getNetWeightG();
        Integer count = (request != null && request.pieceCount() != null && request.pieceCount() > 0)
            ? request.pieceCount()
            : product.getPieceCount();
        if (netW != null && count != null && count > 0) {
            BigDecimal est = netW.divide(BigDecimal.valueOf(count), 3, RoundingMode.HALF_UP);
            return new PieceWeightResolution(est, "USER_ESTIMATED_FROM_NET_WEIGHT", true);
        }
        return new PieceWeightResolution(null, "UNKNOWN", false);
    }

    private NutritionSnapshot normalizeTo100(NutritionFact nf) {
        BigDecimal basis = (nf.getBasisQuantity() != null && nf.getBasisQuantity().compareTo(BigDecimal.ZERO) > 0)
            ? nf.getBasisQuantity()
            : ONE_HUNDRED;
        BigDecimal factor = ONE_HUNDRED.divide(basis, 8, RoundingMode.HALF_UP);
        return new NutritionSnapshot(
            ONE_HUNDRED,
            nf.getBasisUnit() != null ? nf.getBasisUnit() : "g",
            mul(nf.getEnergyKcal(), factor, 2),
            mul(nf.getTotalSugarG(), factor, 3),
            mul(nf.getAddedSugarG(), factor, 3),
            mul(nf.getFreeSugarG(), factor, 3),
            mul(nf.getCarbohydratesG(), factor, 3),
            mul(nf.getProteinG(), factor, 3),
            mul(nf.getFatG(), factor, 3),
            mul(nf.getSaturatedFatG(), factor, 3),
            mul(nf.getTransFatG(), factor, 3),
            mul(nf.getSodiumMg(), factor, 2),
            null
        );
    }

    private NutritionSnapshot scaleFrom100(NutritionSnapshot per100, BigDecimal grams, BigDecimal rdaPct) {
        BigDecimal factor = grams.divide(ONE_HUNDRED, 8, RoundingMode.HALF_UP);
        return new NutritionSnapshot(
            grams.setScale(2, RoundingMode.HALF_UP),
            per100.unit(),
            mul(per100.energyKcal(), factor, 2),
            mul(per100.totalSugarG(), factor, 3),
            mul(per100.addedSugarG(), factor, 3),
            mul(per100.freeSugarG(), factor, 3),
            mul(per100.carbohydratesG(), factor, 3),
            mul(per100.proteinG(), factor, 3),
            mul(per100.fatG(), factor, 3),
            mul(per100.saturatedFatG(), factor, 3),
            mul(per100.transFatG(), factor, 3),
            mul(per100.sodiumMg(), factor, 2),
            rdaPct
        );
    }

    private BigDecimal mul(BigDecimal value, BigDecimal factor, int scale) {
        if (value == null) return null;
        return value.multiply(factor).setScale(scale, RoundingMode.HALF_UP);
    }

    private DailyContext buildDailyContext(UUID userId, NutritionSnapshot selected) {
        if (userId == null) return null;
        UserProfile profile = profileRepository.findByUserIdAndPrimaryTrue(userId).orElse(null);
        BigDecimal recordedTotal = BigDecimal.ZERO;
        BigDecimal recordedAdded = BigDecimal.ZERO;
        BigDecimal recordedFree = BigDecimal.ZERO;
        if (profile != null) {
            var zone = ageCategoryService.validateTimezone(profile.getTimezone());
            LocalDate today = LocalDate.now(zone);
            DailySummary summary = summaryRepository.findByProfileIdAndLocalDate(profile.getId(), today).orElse(null);
            if (summary != null) {
                recordedTotal = summary.getTotalSugarG();
                recordedAdded = summary.getAddedSugarG();
                recordedFree = summary.getFreeSugarG();
            }
        }

        ResolvedGuidelineReference ref = guidelineEngine.resolveForUser(userId, null);
        BigDecimal remainingFree = null;
        String guidelineNote = ref.energyBasisNote();
        if ("RESOLVED".equals(ref.status()) && ref.maxGrams() != null && selected != null) {
            if (selected.freeSugarG() != null) {
                remainingFree = ref.maxGrams().subtract(recordedFree).subtract(selected.freeSugarG())
                    .setScale(2, RoundingMode.HALF_UP);
            } else {
                guidelineNote = "Remaining WHO free-sugar allowance cannot be calculated for this item because verified free sugar content is Unknown.";
            }
        }

        return new DailyContext(
            recordedTotal,
            recordedAdded,
            recordedFree,
            ref.status(),
            ref.sourceBody(),
            ref.guidelineCode(),
            ref.version(),
            ref.ageCategory(),
            ref.maxGrams(),
            remainingFree,
            guidelineNote
        );
    }

    private record PieceWeightResolution(BigDecimal weightG, String source, boolean estimated) {}

    public record PortionCalculationRequest(
        @Min(value = 1, message = "Quantity must be at least 1") Integer biscuitCount,
        @DecimalMin(value = "0.1", message = "Piece weight must be positive") BigDecimal pieceWeightG,
        @DecimalMin(value = "0.1", message = "Net weight must be positive") BigDecimal netWeightG,
        @Min(value = 1, message = "Piece count must be at least 1") Integer pieceCount,
        @DecimalMin(value = "0.1", message = "Serving multiplier must be positive") BigDecimal selectedServings
    ) {}

    public record NutritionSnapshot(
        BigDecimal weightG,
        String unit,
        BigDecimal energyKcal,
        BigDecimal totalSugarG,
        BigDecimal addedSugarG,
        BigDecimal freeSugarG,
        BigDecimal carbohydratesG,
        BigDecimal proteinG,
        BigDecimal fatG,
        BigDecimal saturatedFatG,
        BigDecimal transFatG,
        BigDecimal sodiumMg,
        BigDecimal printedAddedSugarRdaPct
    ) {}

    public record DailyContext(
        BigDecimal recordedTotalSugarG,
        BigDecimal recordedAddedSugarG,
        BigDecimal recordedFreeSugarG,
        String guidelineStatus,
        String guidelineSourceBody,
        String guidelineCode,
        String guidelineVersion,
        String ageCategory,
        BigDecimal guidelineMaxFreeSugarG,
        BigDecimal remainingAfterSelectionFreeSugarG,
        String guidelineNote
    ) {}

    public record PortionCalculationResponse(
        String status,
        UUID productId,
        String productName,
        String categoryType,
        BigDecimal pieceWeightG,
        String pieceWeightSource,
        boolean pieceWeightEstimated,
        int selectedQuantity,
        BigDecimal selectedServings,
        BigDecimal declaredServingSize,
        String declaredServingUnit,
        BigDecimal netWeightG,
        BigDecimal servingsPerPackage,
        boolean servingsApproximate,
        BigDecimal biscuitsPerServing,
        NutritionSnapshot per100g,
        NutritionSnapshot perBiscuit,
        NutritionSnapshot perServing,
        NutritionSnapshot forSelectedQuantity,
        NutritionSnapshot forSelectedServings,
        NutritionSnapshot wholePack,
        DailyContext dailyContext,
        List<String> warnings,
        List<String> explanation,
        boolean autoLogged
    ) {}
}
