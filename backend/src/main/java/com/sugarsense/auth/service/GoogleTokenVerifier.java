package com.sugarsense.auth.service;

import com.sugarsense.common.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
public class GoogleTokenVerifier {

    private final String googleClientId;

    public GoogleTokenVerifier(
        @Value("${sugarsense.auth.google-client-id:}") String googleClientId
    ) {
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
    }

    public VerifiedGoogleUser verify(String idToken) {
        if (googleClientId.isEmpty()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "GOOGLE_OAUTH_NOT_CONFIGURED",
                "Google sign-in is not configured in this environment yet."
            );
        }
        // Production hook: validate signature, issuer, audience == googleClientId, and exp
        // using GoogleIdTokenVerifier before trusting claims.
        throw new ApiException(
            HttpStatus.NOT_IMPLEMENTED,
            "GOOGLE_VERIFIER_PENDING",
            "Google ID token verification will be enabled once OAuth credentials are provisioned."
        );
    }

    public record VerifiedGoogleUser(String subject, String email, boolean emailVerified) {}
}
