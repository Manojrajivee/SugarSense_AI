package com.sugarsense.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import io.jsonwebtoken.JwtException;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String TEST_SECRET = "test-secret-key-that-is-longer-than-32-bytes!";

    @Test
    void issuesAndParsesValidAccessToken() {
        JwtService service = new JwtService(TEST_SECRET, 15);
        UUID userId = UUID.randomUUID();

        String token = service.issueAccessToken(userId, "USER");
        JwtService.ParsedToken parsed = service.parseAccessToken(token);

        assertEquals(userId, parsed.userId());
        assertEquals("USER", parsed.role());
    }

    @Test
    void rejectsTamperedToken() {
        JwtService service = new JwtService(TEST_SECRET, 15);
        String token = service.issueAccessToken(UUID.randomUUID(), "USER") + "tampered";
        assertThrows(JwtException.class, () -> service.parseAccessToken(token));
    }

    @Test
    void rejectsShortSecret() {
        assertThrows(IllegalArgumentException.class, () -> new JwtService("too-short", 15));
    }
}
