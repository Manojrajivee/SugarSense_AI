package com.sugarsense.scanner.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sugarsense.scanner.dto.ScanDtos.ParsedNutritionFields;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class NutritionLabelParserTest {

    private final NutritionLabelParser parser = new NutritionLabelParser();

    @Test
    void parsesCompleteIndianFssaiStyleLabel() {
        String label = """
            Nutrition Information (Per 100 g)
            Serving Size: 30 g
            Energy: 465 kcal
            Protein: 6.5 g
            Carbohydrate: 69.2 g
            Total Sugars: 24.0 g
            Added Sugars: 18.5 g
            Total Fat: 18.0 g
            """;

        ParsedNutritionFields parsed = parser.parse(label);
        assertEquals(0, new BigDecimal("100").compareTo(parsed.basisQuantity()));
        assertEquals("g", parsed.basisUnit());
        assertEquals(new BigDecimal("30"), parsed.servingSize());
        assertEquals("g", parsed.servingUnit());
        assertEquals(new BigDecimal("465"), parsed.energyKcal());
        assertEquals(new BigDecimal("24.0"), parsed.totalSugarG());
        assertEquals(new BigDecimal("18.5"), parsed.addedSugarG());
        assertNull(parsed.freeSugarG());
        assertEquals(new BigDecimal("69.2"), parsed.carbohydratesG());
        assertEquals(new BigDecimal("6.5"), parsed.proteinG());
        assertEquals(new BigDecimal("18.0"), parsed.fatG());
        assertTrue(parsed.warnings().isEmpty());
    }

    @Test
    void keepsMissingAddedSugarNullAndWarns() {
        // Critical Test #4: never invent or default missing added sugar to 0.
        String label = """
            Per 100 ml
            Energy 44 kcal
            Carbohydrates 10.6 g
            Total Sugars 10.6 g
            """;

        ParsedNutritionFields parsed = parser.parse(label);
        assertEquals("ml", parsed.basisUnit());
        assertEquals(new BigDecimal("10.6"), parsed.totalSugarG());
        assertNull(parsed.addedSugarG());
        assertNull(parsed.freeSugarG());
        assertFalse(parsed.warnings().isEmpty());
    }

    @Test
    void warnsWhenAddedSugarExceedsTotalSugar() {
        String label = """
            Per 100 g
            Total Sugars: 10 g
            Added Sugars: 15 g
            """;

        ParsedNutritionFields parsed = parser.parse(label);
        assertTrue(parsed.warnings().stream().anyMatch(w -> w.contains("exceeds total sugar")));
    }
}
