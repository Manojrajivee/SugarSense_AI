package com.sugarsense.auth.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private final SecretKey signingKey;
    private final long accessExpirySeconds;

    public JwtService(
        @Value("${sugarsense.auth.jwt-secret}") String secret,
        @Value("${sugarsense.auth.access-expiry-minutes:15}") long accessExpiryMinutes
    ) {
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalArgumentException("JWT secret must be at least 32 bytes long");
        }
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessExpirySeconds = accessExpiryMinutes * 60;
    }

    public String issueAccessToken(UUID userId, String role) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(accessExpirySeconds);
        return Jwts.builder()
            .subject(userId.toString())
            .claim("role", role)
            .issuedAt(Date.from(now))
            .expiration(Date.from(expiry))
            .signWith(signingKey)
            .compact();
    }

    public ParsedToken parseAccessToken(String token) {
        Claims claims = Jwts.parser()
            .verifyWith(signingKey)
            .build()
            .parseSignedClaims(token)
            .getPayload();
        UUID userId = UUID.fromString(claims.getSubject());
        String role = claims.get("role", String.class);
        return new ParsedToken(userId, role != null ? role : "USER");
    }

    public long getAccessExpirySeconds() {
        return accessExpirySeconds;
    }

    public record ParsedToken(UUID userId, String role) {}
}
