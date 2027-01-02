package com.sugarsense.food.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class HiddenSugarDetectorTest {

    private final HiddenSugarDetector detector = new HiddenSugarDetector();

    @Test
    void detectsCommonHiddenSugarIngredientsWithoutGuessingGrams() {
        String ingredients = "Wheat flour, glucose syrup, palm oil, maltodextrin, dextrose, salt, honey";
        var result = detector.detect(ingredients);

        assertEquals(4, result.detectedCount());
        assertTrue(result.disclaimerEn().contains("does not establish exact sugar grams"));
        assertTrue(result.detectedIngredients().stream().anyMatch(i -> i.ingredient().equals("Glucose Syrup")));
        assertTrue(result.detectedIngredients().stream().anyMatch(i -> i.ingredient().equals("Maltodextrin")));
        assertTrue(result.detectedIngredients().stream().anyMatch(i -> i.ingredient().equals("Dextrose")));
        assertTrue(result.detectedIngredients().stream().anyMatch(i -> i.ingredient().equals("Honey")));
    }

    @Test
    void returnsZeroMatchesWhenNoSweetenersPresent() {
        var result = detector.detect("Roasted oats, almonds, sea salt");
        assertEquals(0, result.detectedCount());
    }
}
