package com.sugarsense.integration.openfoodfacts;

import com.fasterxml.jackson.databind.JsonNode;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult.OpenFoodFactsProduct;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult.Status;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

@Component
public class OpenFoodFactsClient {

    private static final Logger log = LoggerFactory.getLogger(OpenFoodFactsClient.class);
    private static final Pattern QUANTITY_PATTERN =
        Pattern.compile("(?i)([0-9]+(?:\\.[0-9]+)?)\\s*(kg|g|ml|l)\\b");
    private static final BigDecimal ONE_THOUSAND = new BigDecimal("1000");

    private final RestClient restClient;
    private final String baseUrl;

    public OpenFoodFactsClient(
        @Value("${sugarsense.integrations.open-food-facts-url:https://world.openfoodfacts.org}") String baseUrl
    ) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(8));

        this.restClient = RestClient.builder()
            .baseUrl(this.baseUrl)
            .requestFactory(factory)
            .defaultHeader("User-Agent", "SugarSenseAI/1.0 (https://github.com/Manojrajivee/SugarSense_AI)")
            .build();
    }

    public OpenFoodFactsLookupResult lookupBarcode(String barcode) {
        try {
            JsonNode root = restClient.get()
                .uri("/api/v2/product/{barcode}.json", barcode)
                .retrieve()
                .body(JsonNode.class);

            if (root == null || root.path("status").asInt(0) != 1) {
                return new OpenFoodFactsLookupResult(Status.NOT_FOUND, null);
            }

            JsonNode product = root.path("product");
            String name = nonBlank(product.path("product_name").asText(null));
            if (name == null) {
                name = nonBlank(product.path("product_name_en").asText(null));
            }
            if (name == null) {
                return new OpenFoodFactsLookupResult(Status.NOT_FOUND, null);
            }

            JsonNode nutriments = product.path("nutriments");
            ParsedAmount serving = parseQuantity(product.path("serving_size").asText(null));
            ParsedAmount netWeight = parseQuantity(product.path("quantity").asText(null));

            // Sodium is reported in g/100g by Open Food Facts; convert strictly to mg/100g.
            BigDecimal sodiumG100 = decimalOrNull(nutriments, "sodium_100g");
            BigDecimal sodiumMg100 = sodiumG100 != null
                ? sodiumG100.multiply(ONE_THOUSAND).setScale(3, RoundingMode.HALF_UP)
                : null;

            String imageUrl = nonBlank(product.path("image_front_url").asText(null));
            if (imageUrl == null) {
                imageUrl = nonBlank(product.path("image_url").asText(null));
            }

            String ingredientsText = nonBlank(product.path("ingredients_text").asText(null));
            if (ingredientsText == null) {
                ingredientsText = nonBlank(product.path("ingredients_text_en").asText(null));
            }

            String sourceUrl = this.baseUrl + "/product/" + barcode;

            OpenFoodFactsProduct mapped = new OpenFoodFactsProduct(
                barcode,
                name,
                nonBlank(product.path("brands").asText(null)),
                firstCategory(product.path("categories").asText(null)),
                normalizeCountry(product.path("countries_tags")),
                imageUrl,
                ingredientsText,
                netWeight.size(),
                netWeight.unit(),
                serving.size(),
                serving.unit(),
                decimalOrNull(nutriments, "energy-kcal_100g"),
                decimalOrNull(nutriments, "sugars_100g"),
                // Missing added/free sugars MUST remain NULL (never 0).
                decimalOrNull(nutriments, "added-sugars_100g"),
                decimalOrNull(nutriments, "free-sugars_100g"),
                decimalOrNull(nutriments, "proteins_100g"),
                decimalOrNull(nutriments, "carbohydrates_100g"),
                decimalOrNull(nutriments, "fat_100g"),
                decimalOrNull(nutriments, "saturated-fat_100g"),
                sodiumMg100,
                sourceUrl,
                Instant.now()
            );
            return new OpenFoodFactsLookupResult(Status.FOUND, mapped);
        } catch (HttpClientErrorException.NotFound ex) {
            log.info("Open Food Facts product not found for barcode={}", barcode);
            return new OpenFoodFactsLookupResult(Status.NOT_FOUND, null);
        } catch (Exception ex) {
            log.warn("Open Food Facts lookup failed for barcode={}: {}", barcode, ex.getMessage());
            return new OpenFoodFactsLookupResult(Status.EXTERNAL_ERROR, null);
        }
    }

    private BigDecimal decimalOrNull(JsonNode nutriments, String field) {
        JsonNode node = nutriments.path(field);
        if (node.isMissingNode() || node.isNull()) {
            return null;
        }
        try {
            String raw = node.asText().trim();
            if (raw.isEmpty()) return null;
            BigDecimal val = new BigDecimal(raw);
            return val.compareTo(BigDecimal.ZERO) < 0 ? null : val;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private ParsedAmount parseQuantity(String raw) {
        if (raw == null || raw.isBlank()) {
            return new ParsedAmount(null, null);
        }
        Matcher matcher = QUANTITY_PATTERN.matcher(raw);
        if (!matcher.find()) {
            return new ParsedAmount(null, null);
        }
        BigDecimal value = new BigDecimal(matcher.group(1));
        String unit = matcher.group(2).toLowerCase();
        if ("kg".equals(unit)) {
            value = value.multiply(ONE_THOUSAND);
            unit = "g";
        } else if ("l".equals(unit)) {
            value = value.multiply(ONE_THOUSAND);
            unit = "ml";
        }
        return new ParsedAmount(value.setScale(3, RoundingMode.HALF_UP), unit);
    }

    private String nonBlank(String s) {
        return (s == null || s.isBlank()) ? null : s.trim();
    }

    private String firstCategory(String categories) {
        if (categories == null || categories.isBlank()) {
            return null;
        }
        String first = categories.split(",")[0].trim();
        return first.length() > 100 ? first.substring(0, 100) : first;
    }

    private String normalizeCountry(JsonNode tags) {
        if (tags != null && tags.isArray() && !tags.isEmpty()) {
            String raw = tags.get(0).asText("");
            if (raw.contains("india")) return "IN";
        }
        return null;
    }

    private record ParsedAmount(BigDecimal size, String unit) {}
}
