package com.sugarsense.integration.openfoodfacts;

import com.fasterxml.jackson.databind.JsonNode;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult.OpenFoodFactsProduct;
import com.sugarsense.integration.openfoodfacts.OpenFoodFactsLookupResult.Status;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class OpenFoodFactsClient {

    private static final Logger log = LoggerFactory.getLogger(OpenFoodFactsClient.class);
    private static final Pattern SERVING_PATTERN =
        Pattern.compile("([0-9]+(?:\\.[0-9]+)?)\\s*(g|ml|G|ML)\\b");

    private final RestClient restClient;

    public OpenFoodFactsClient(
        @Value("${sugarsense.integrations.open-food-facts-url:https://world.openfoodfacts.org}") String baseUrl
    ) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(4));
        factory.setReadTimeout(Duration.ofSeconds(6));

        this.restClient = RestClient.builder()
            .baseUrl(baseUrl)
            .requestFactory(factory)
            .defaultHeader("User-Agent", "SugarSenseAI/0.1 (contact: support@sugarsense.local)")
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
                return new OpenFoodFactsLookupResult(Status.NOT_FOUND, null);
            }

            JsonNode nutriments = product.path("nutriments");
            ParsedServing serving = parseServing(product.path("serving_size").asText(null));

            OpenFoodFactsProduct mapped = new OpenFoodFactsProduct(
                barcode,
                name,
                nonBlank(product.path("brands").asText(null)),
                firstCategory(product.path("categories").asText(null)),
                normalizeCountry(product.path("countries_tags")),
                serving.size(),
                serving.unit(),
                decimalOrNull(nutriments, "energy-kcal_100g"),
                decimalOrNull(nutriments, "sugars_100g"),
                // Missing added/free sugars MUST stay null (Critical Test #4).
                decimalOrNull(nutriments, "added-sugars_100g"),
                decimalOrNull(nutriments, "free-sugars_100g"),
                decimalOrNull(nutriments, "proteins_100g"),
                decimalOrNull(nutriments, "carbohydrates_100g"),
                decimalOrNull(nutriments, "fat_100g")
            );
            return new OpenFoodFactsLookupResult(Status.FOUND, mapped);
        } catch (Exception ex) {
            // Critical Test #10: external API failure must never crash the application.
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
            BigDecimal val = new BigDecimal(node.asText().trim());
            return val.compareTo(BigDecimal.ZERO) < 0 ? null : val;
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private ParsedServing parseServing(String raw) {
        if (raw == null || raw.isBlank()) {
            return new ParsedServing(null, null);
        }
        Matcher matcher = SERVING_PATTERN.matcher(raw);
        if (!matcher.find()) {
            return new ParsedServing(null, null);
        }
        return new ParsedServing(new BigDecimal(matcher.group(1)), matcher.group(2).toLowerCase());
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

    private record ParsedServing(BigDecimal size, String unit) {}
}
