package com.sugarsense.scanner.service;

import com.sugarsense.scanner.dto.ScanDtos.ParsedNutritionFields;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/**
 * Deterministic nutrition label parser for Indian (FSSAI) & international labels.
 * Missing fields strictly remain NULL — never defaulted to 0 or guessed.
 */
@Service
public class NutritionLabelParser {

    private static final Pattern BASIS_PATTERN =
        Pattern.compile("(?i)\\bper\\s*([0-9]+(?:\\.[0-9]+)?)\\s*(g|ml)\\b");
    private static final Pattern SERVING_PATTERN =
        Pattern.compile("(?i)(?:serving\\s*size|serve\\s*size|1\\s*serving)\\s*[:=\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*(g|ml)\\b");
    private static final Pattern ENERGY_PATTERN =
        Pattern.compile("(?i)(?:energy|calories?)\\s*[:\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*kcal\\b");
    private static final Pattern ADDED_SUGAR_PATTERN =
        Pattern.compile("(?i)added\\s*sugars?\\s*[:\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*g?\\b");
    private static final Pattern FREE_SUGAR_PATTERN =
        Pattern.compile("(?i)free\\s*sugars?\\s*[:\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*g?\\b");
    private static final Pattern TOTAL_SUGAR_PATTERN =
        Pattern.compile("(?i)(?:total\\s*sugars?|of\\s*which\\s*sugars?|(?<!added\\s)(?<!free\\s)sugars?)\\s*[:\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*g?\\b");
    private static final Pattern CARBS_PATTERN =
        Pattern.compile("(?i)(?:total\\s*)?carbohydrates?\\s*[:\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*g?\\b");
    private static final Pattern PROTEIN_PATTERN =
        Pattern.compile("(?i)proteins?\\s*[:\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*g?\\b");
    private static final Pattern FAT_PATTERN =
        Pattern.compile("(?i)(?:total\\s*)?fat\\s*[:\\-]?\\s*([0-9]+(?:\\.[0-9]+)?)\\s*g?\\b");

    public ParsedNutritionFields parse(String rawText) {
        String text = rawText == null ? "" : rawText;
        List<String> warnings = new ArrayList<>();

        BigDecimal basisQty = new BigDecimal("100.000");
        String basisUnit = "g";
        Matcher basisMatcher = BASIS_PATTERN.matcher(text);
        if (basisMatcher.find()) {
            basisQty = toNonNegative(basisMatcher.group(1));
            basisUnit = basisMatcher.group(2).toLowerCase();
        } else {
            warnings.add("Basis quantity not detected; defaulted to per 100 g for confirmation.");
        }

        BigDecimal servingSize = null;
        String servingUnit = null;
        Matcher servingMatcher = SERVING_PATTERN.matcher(text);
        if (servingMatcher.find()) {
            servingSize = toNonNegative(servingMatcher.group(1));
            servingUnit = servingMatcher.group(2).toLowerCase();
        }

        BigDecimal energyKcal = extractDecimal(ENERGY_PATTERN, text);
        BigDecimal addedSugarG = extractDecimal(ADDED_SUGAR_PATTERN, text);
        BigDecimal freeSugarG = extractDecimal(FREE_SUGAR_PATTERN, text);
        BigDecimal totalSugarG = extractDecimal(TOTAL_SUGAR_PATTERN, text);
        BigDecimal carbsG = extractDecimal(CARBS_PATTERN, text);
        BigDecimal proteinG = extractDecimal(PROTEIN_PATTERN, text);
        BigDecimal fatG = extractDecimal(FAT_PATTERN, text);

        if (totalSugarG == null) {
            warnings.add("Total sugar was not found on the label.");
        }
        if (addedSugarG == null && freeSugarG == null) {
            warnings.add("Added/free sugar was not found; kept as Unknown.");
        }
        if (totalSugarG != null && addedSugarG != null && addedSugarG.compareTo(totalSugarG) > 0) {
            warnings.add("Parsed added sugar exceeds total sugar; please check the label.");
        }
        if (totalSugarG != null && freeSugarG != null && freeSugarG.compareTo(totalSugarG) > 0) {
            warnings.add("Parsed free sugar exceeds total sugar; please check the label.");
        }
        if (carbsG != null && totalSugarG != null && totalSugarG.compareTo(carbsG) > 0) {
            warnings.add("Parsed total sugar exceeds carbohydrates; please check the label.");
        }

        int foundCount = 0;
        if (energyKcal != null) foundCount++;
        if (totalSugarG != null) foundCount++;
        if (addedSugarG != null || freeSugarG != null) foundCount++;
        if (carbsG != null) foundCount++;
        if (proteinG != null) foundCount++;
        if (fatG != null) foundCount++;

        BigDecimal confidence = BigDecimal.valueOf(foundCount)
            .divide(BigDecimal.valueOf(6), 4, RoundingMode.HALF_UP);

        return new ParsedNutritionFields(
            basisQty,
            basisUnit,
            servingSize,
            servingUnit,
            energyKcal,
            totalSugarG,
            addedSugarG,
            freeSugarG,
            proteinG,
            carbsG,
            fatG,
            confidence,
            warnings
        );
    }

    private BigDecimal extractDecimal(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        if (!matcher.find()) {
            return null;
        }
        return toNonNegative(matcher.group(1));
    }

    private BigDecimal toNonNegative(String raw) {
        try {
            BigDecimal val = new BigDecimal(raw);
            return val.compareTo(BigDecimal.ZERO) < 0 ? null : val;
        } catch (NumberFormatException ex) {
            return null;
        }
    }
}
