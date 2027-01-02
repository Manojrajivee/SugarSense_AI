package com.sugarsense.food.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.sugarsense.food.service.BarcodeValidator.Format;
import org.junit.jupiter.api.Test;

class BarcodeValidatorTest {

    @Test
    void acceptsKnownValidEan13() {
        var r = BarcodeValidator.validateRetailBarcode("3017620422003"); // Nutella
        assertTrue(r.valid());
        assertEquals(Format.EAN_13, r.format());

        var r2 = BarcodeValidator.validateRetailBarcode("5901234123457"); // GS1 example
        assertTrue(r2.valid());
        assertEquals(Format.EAN_13, r2.format());
    }

    @Test
    void rejectsInvalidEan13Checksum() {
        var r = BarcodeValidator.validateRetailBarcode("3017620422004");
        assertFalse(r.valid());
        assertEquals(Format.EAN_13, r.format());
    }

    @Test
    void acceptsKnownValidEan8AndRejectsInvalid() {
        var ok = BarcodeValidator.validateRetailBarcode("96385074");
        assertTrue(ok.valid());
        assertEquals(Format.EAN_8, ok.format());

        var bad = BarcodeValidator.validateRetailBarcode("96385075");
        assertFalse(bad.valid());
    }

    @Test
    void acceptsKnownValidUpcaAndRejectsInvalid() {
        var ok = BarcodeValidator.validateRetailBarcode("036000291452");
        assertTrue(ok.valid());
        assertEquals(Format.UPC_A, ok.format());

        var bad = BarcodeValidator.validateRetailBarcode("036000291453");
        assertFalse(bad.valid());
    }

    @Test
    void acceptsKnownValidUpceAndRejectsInvalid() {
        var ok = BarcodeValidator.validateWithFormat("04252614", "UPC_E");
        assertTrue(ok.valid());
        assertEquals(Format.UPC_E, ok.format());

        var bad = BarcodeValidator.validateWithFormat("04252615", "UPC_E");
        assertFalse(bad.valid());
    }

    @Test
    void rejectsIncompleteAndUnsupportedBarcodes() {
        assertFalse(BarcodeValidator.validateRetailBarcode("12345").valid());
        assertFalse(BarcodeValidator.validateWithFormat("3017620422003", "CODE_128").valid());
        assertFalse(BarcodeValidator.validateRetailBarcode("ABC1234567890").valid());
    }
}
