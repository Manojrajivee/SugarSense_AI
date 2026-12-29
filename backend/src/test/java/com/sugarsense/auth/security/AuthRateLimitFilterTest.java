package com.sugarsense.auth.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

class AuthRateLimitFilterTest {

    @Test
    void blocksExcessRequestsAfterMinuteWindowThreshold() {
        AuthRateLimitFilter filter = new AuthRateLimitFilter();
        String key = "127.0.0.1:/api/v1/auth/login";
        for (int i = 0; i < 30; i++) {
            assertTrue(filter.allow(key));
        }
        assertFalse(filter.allow(key));
    }
}
