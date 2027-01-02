package com.sugarsense.food.service;

import java.util.Locale;

/**
 * GS1 barcode format and modulo-10 check-digit validator.
 * Never modifies, pads, or guesses missing barcode digits.
 */
public final class BarcodeValidator {

    private BarcodeValidator() {}

    public enum Format {
        EAN_13,
        EAN_8,
        UPC_A,
        UPC_E,
        GTIN_14,
        UNSUPPORTED
    }

    public record ValidationResult(
        boolean valid,
        Format format,
        String normalizedBarcode,
        String reason
    ) {}

    public static ValidationResult validateRetailBarcode(String rawBarcode) {
        if (rawBarcode == null || rawBarcode.isBlank()) {
            return new ValidationResult(false, Format.UNSUPPORTED, "", "Barcode is empty.");
        }
        String cleaned = rawBarcode.trim().replaceAll("\\s+", "");
        if (!cleaned.matches("^\\d+$")) {
            return new ValidationResult(false, Format.UNSUPPORTED, cleaned, "Unsupported barcode format. Only numeric retail barcodes are allowed.");
        }

        return switch (cleaned.length()) {
            case 13 -> checkResult(cleaned, Format.EAN_13, isValidGs1Mod10(cleaned));
            case 12 -> checkResult(cleaned, Format.UPC_A, isValidGs1Mod10(cleaned));
            case 14 -> checkResult(cleaned, Format.GTIN_14, isValidGs1Mod10(cleaned));
            case 8 -> {
                boolean validEan8 = isValidGs1Mod10(cleaned);
                if (validEan8) {
                    yield new ValidationResult(true, Format.EAN_8, cleaned, null);
                }
                if (cleaned.charAt(0) == '0' || cleaned.charAt(0) == '1') {
                    String expanded = expandUpceToUpca(cleaned);
                    if (expanded != null && isValidGs1Mod10(expanded)) {
                        yield new ValidationResult(true, Format.UPC_E, cleaned, null);
                    }
                }
                yield new ValidationResult(false, Format.EAN_8, cleaned, "Invalid barcode checksum. Check the product barcode and retry.");
            }
            default -> new ValidationResult(false, Format.UNSUPPORTED, cleaned, "Incomplete or unsupported barcode length (" + cleaned.length() + " digits).");
        };
    }

    public static ValidationResult validateWithFormat(String rawBarcode, String formatHint) {
        if (rawBarcode == null || rawBarcode.isBlank()) {
            return new ValidationResult(false, Format.UNSUPPORTED, "", "Barcode is empty.");
        }
        String cleaned = rawBarcode.trim().replaceAll("\\s+", "");
        if (!cleaned.matches("^\\d+$")) {
            return new ValidationResult(false, Format.UNSUPPORTED, cleaned, "Barcode must contain digits only.");
        }
        if (formatHint == null || formatHint.isBlank()) {
            return validateRetailBarcode(cleaned);
        }
        String norm = formatHint.trim().toUpperCase(Locale.ROOT).replace('-', '_');
        return switch (norm) {
            case "EAN_13", "EAN13" -> cleaned.length() == 13
                ? checkResult(cleaned, Format.EAN_13, isValidGs1Mod10(cleaned))
                : new ValidationResult(false, Format.EAN_13, cleaned, "EAN-13 must have exactly 13 digits.");
            case "EAN_8", "EAN8" -> cleaned.length() == 8
                ? checkResult(cleaned, Format.EAN_8, isValidGs1Mod10(cleaned))
                : new ValidationResult(false, Format.EAN_8, cleaned, "EAN-8 must have exactly 8 digits.");
            case "UPC_A", "UPCA" -> cleaned.length() == 12
                ? checkResult(cleaned, Format.UPC_A, isValidGs1Mod10(cleaned))
                : new ValidationResult(false, Format.UPC_A, cleaned, "UPC-A must have exactly 12 digits.");
            case "UPC_E", "UPCE" -> {
                if (cleaned.length() != 8 || (cleaned.charAt(0) != '0' && cleaned.charAt(0) != '1')) {
                    yield new ValidationResult(false, Format.UPC_E, cleaned, "UPC-E must have 8 digits starting with 0 or 1.");
                }
                String expanded = expandUpceToUpca(cleaned);
                yield checkResult(cleaned, Format.UPC_E, expanded != null && isValidGs1Mod10(expanded));
            }
            default -> new ValidationResult(false, Format.UNSUPPORTED, cleaned, "Unsupported barcode format: " + formatHint);
        };
    }

    /**
     * Standard GS1 Modulo-10 check digit verification for EAN-8, UPC-A, EAN-13, GTIN-14.
     * Weights alternate 3, 1, 3, 1... moving from the rightmost payload digit toward the left.
     */
    public static boolean isValidGs1Mod10(String digits) {
        if (digits == null || digits.length() < 2 || !digits.matches("^\\d+$")) {
            return false;
        }
        int checkDigit = digits.charAt(digits.length() - 1) - '0';
        int sum = 0;
        int weight = 3;
        for (int i = digits.length() - 2; i >= 0; i--) {
            int d = digits.charAt(i) - '0';
            sum += d * weight;
            weight = (weight == 3) ? 1 : 3;
        }
        int computed = (10 - (sum % 10)) % 10;
        return computed == checkDigit;
    }

    /**
     * Expands an 8-digit UPC-E barcode (NS + 6 payload digits + check digit)
     * into its 12-digit UPC-A equivalent for checksum verification only.
     */
    public static String expandUpceToUpca(String upce) {
        if (upce == null || !upce.matches("^[01]\\d{7}$")) {
            return null;
        }
        char ns = upce.charAt(0);
        char d1 = upce.charAt(1);
        char d2 = upce.charAt(2);
        char d3 = upce.charAt(3);
        char d4 = upce.charAt(4);
        char d5 = upce.charAt(5);
        char d6 = upce.charAt(6);
        char check = upce.charAt(7);

        String body = switch (d6) {
            case '0', '1', '2' -> "" + d1 + d2 + d6 + "0000" + d3 + d4 + d5;
            case '3' -> "" + d1 + d2 + d3 + "00000" + d4 + d5;
            case '4' -> "" + d1 + d2 + d3 + d4 + "00000" + d5;
            default -> "" + d1 + d2 + d3 + d4 + d5 + "0000" + d6;
        };
        return ns + body + check;
    }

    private static ValidationResult checkResult(String digits, Format format, boolean valid) {
        return valid
            ? new ValidationResult(true, format, digits, null)
            : new ValidationResult(false, format, digits, "Invalid " + format.name() + " checksum. Check the product barcode and retry.");
    }
}
