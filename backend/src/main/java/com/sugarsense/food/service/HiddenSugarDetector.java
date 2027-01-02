package com.sugarsense.food.service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/**
 * Hidden Sugar Ingredient Detector.
 * Hard rule: detecting an ingredient NEVER estimates or calculates exact sugar grams.
 */
@Service
public class HiddenSugarDetector {

    private static final List<IngredientRule> RULES = List.of(
        new IngredientRule("high fructose corn syrup", "High Fructose Corn Syrup",
            "Liquid sweetener made from corn starch; adds free/added sugar.",
            "சோள மாவிலிருந்து தயாரிக்கப்படும் திரவ இனிப்பூட்டி; சேர்க்கப்பட்ட சர்க்கரை வகையாகும்."),
        new IngredientRule("glucose syrup", "Glucose Syrup",
            "Concentrated sugar syrup used for sweetness and texture.",
            "இனிப்பு மற்றும் மென்மைக்காக சேர்க்கப்படும் குளுக்கோஸ் சிரப்."),
        new IngredientRule("liquid glucose", "Liquid Glucose",
            "Concentrated glucose solution commonly used in candies and biscuits.",
            "மிட்டாய் மற்றும் பிஸ்கட்டில் பயன்படுத்தப்படும் திரவ குளுக்கோஸ்."),
        new IngredientRule("fructose syrup", "Fructose Syrup",
            "Refined syrup high in fructose, counted as added sugar.",
            "அதிக ஃபிரக்டோஸ் கொண்ட சுத்திகரிக்கப்பட்ட சர்க்கரை சிரப்."),
        new IngredientRule("corn syrup", "Corn Syrup",
            "Sweet syrup derived from corn starch.",
            "சோளத்திலிருந்து தயாரிக்கப்படும் இனிப்பு சிரப்."),
        new IngredientRule("invert sugar", "Invert Sugar",
            "Liquid mixture of glucose and fructose used in baked goods.",
            "குளுக்கோஸ் மற்றும் ஃபிரக்டோஸ் கலந்த திரவ சர்க்கரை."),
        new IngredientRule("maltodextrin", "Maltodextrin",
            "Starch-derived carbohydrate often grouped near sweeteners; affects glycemic load.",
            "மாவிலிருந்து தயாரிக்கப்படும் கார்போஹைட்ரேட்; சர்க்கரை அளவில் மாற்றம் ஏற்படுத்தலாம்."),
        new IngredientRule("dextrose", "Dextrose",
            "Another name for glucose, commonly added to packaged foods.",
            "குளுக்கோஸின் மற்றொரு பெயர்; பேக்கேஜ் உணவுகளில் சேர்க்கப்படும்."),
        new IngredientRule("maltose", "Maltose",
            "Malt sugar formed from two glucose molecules.",
            "இரண்டு குளுக்கோஸ் மூலக்கூறுகளால் ஆன மால்ட் சர்க்கரை."),
        new IngredientRule("sucrose", "Sucrose",
            "Standard table sugar (white/refined sugar).",
            "சாதாரண வெள்ளை சர்க்கரை."),
        new IngredientRule("brown sugar", "Brown Sugar",
            "Sucrose with molasses; still counts as added sugar.",
            "வெல்லப்பாகு கலந்த சர்க்கரை; இதுவும் சேர்க்கப்பட்ட சர்க்கரையே."),
        new IngredientRule("cane sugar", "Cane Sugar",
            "Sugar refined from sugarcane juice.",
            "கரும்புச் சாற்றிலிருந்து தயாரிக்கப்படும் சர்க்கரை."),
        new IngredientRule("fruit juice concentrate", "Fruit Juice Concentrate",
            "Concentrated fruit juice used as a sweetener; counts as free sugar.",
            "இனிப்பிற்காக சேர்க்கப்படும் பழச்சாறு செறிவு; தனியான சர்க்கரையில் அடங்கும்."),
        new IngredientRule("date syrup", "Date Syrup",
            "Syrup made from dates; counts as free sugar despite being plant-derived.",
            "பேரீச்சம்பழ சிரப்; இயற்கை மூலமாக இருந்தாலும் தனியான சர்க்கரையே."),
        new IngredientRule("honey", "Honey",
            "Natural sweetener classified as free sugar by WHO.",
            "இயற்கையான தேன்; WHO வழிகாட்டுதலின்படி தனியான சர்க்கரை."),
        new IngredientRule("jaggery", "Jaggery",
            "Traditional unrefined cane/palm sugar; still contributes to free sugar intake.",
            "வெல்லம் / கருப்பட்டி; பாரம்பரிய இனிப்பு என்றாலும் தனியான சர்க்கரையே."),
        new IngredientRule("molasses", "Molasses",
            "Thick dark syrup left after sugar refining.",
            "சர்க்கரை சுத்திகரிப்பின்போது கிடைக்கும் வெல்லப்பாகு."),
        new IngredientRule("maple syrup", "Maple Syrup",
            "Concentrated tree sap sweetener; classified as free sugar.",
            "மேப்பிள் சிரப்; தனியான சர்க்கரை வகையாகும்."),
        new IngredientRule("agave", "Agave Syrup",
            "Sweet syrup high in fructose.",
            "அதிக ஃபிரக்டோஸ் கொண்ட அகேவ் சிரப்.")
    );

    public DetectionResult detect(String ingredientList) {
        String text = ingredientList == null ? "" : ingredientList;
        List<DetectedIngredient> matches = new ArrayList<>();

        for (IngredientRule rule : RULES) {
            Pattern pattern = Pattern.compile("(?i)\\b" + Pattern.quote(rule.needle()) + "\\b");
            if (pattern.matcher(text).find()) {
                matches.add(new DetectedIngredient(rule.displayName(), rule.enNote(), rule.taNote()));
            }
        }

        String disclaimerEn = "Presence of a sweetening ingredient does not establish exact sugar grams. Always check the nutrition facts table.";
        String disclaimerTa = "ஒரு இனிப்பு மூலப்பொருள் இருப்பதால் அதன் சரியான கிராம் அளவைக் கணக்கிட முடியாது. எப்போதும் ஊட்டச்சத்து அட்டவணையைச் சரிபார்க்கவும்.";

        return new DetectionResult(matches.size(), matches, disclaimerEn, disclaimerTa);
    }

    private record IngredientRule(String needle, String displayName, String enNote, String taNote) {}
    public record DetectedIngredient(String ingredient, String explanationEn, String explanationTa) {}
    public record DetectionResult(
        int detectedCount,
        List<DetectedIngredient> detectedIngredients,
        String disclaimerEn,
        String disclaimerTa
    ) {}
}
