package com.sugarsense.common.response;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class ApiResponseTest {

    @Test
    void okResponseIncludesDataAndTimestamp() {
        ApiResponse<String> response = ApiResponse.ok("healthy");
        assertTrue(response.success());
        assertEquals("healthy", response.data());
        assertNull(response.error());
        assertNotNull(response.meta().get("timestamp"));
    }

    @Test
    void failResponseIncludesStructuredError() {
        ApiResponse<Void> response = ApiResponse.fail("VALIDATION_ERROR", "quantity must be positive");
        assertFalse(response.success());
        assertNull(response.data());
        assertEquals("VALIDATION_ERROR", response.error().code());
        assertEquals("quantity must be positive", response.error().message());
    }
}
