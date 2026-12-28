package com.sugarsense.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.sugarsense.auth.dto.AuthDtos.AuthResult;
import com.sugarsense.auth.dto.AuthDtos.GuestRequest;
import com.sugarsense.auth.dto.AuthDtos.LoginRequest;
import com.sugarsense.auth.dto.AuthDtos.OtpVerifyRequest;
import com.sugarsense.auth.dto.AuthDtos.RegisterRequest;
import com.sugarsense.auth.entity.AppUser;
import com.sugarsense.auth.entity.AuthIdentity;
import com.sugarsense.auth.entity.AuthSession;
import com.sugarsense.auth.entity.OtpVerification;
import com.sugarsense.auth.repository.AppUserRepository;
import com.sugarsense.auth.repository.AuthIdentityRepository;
import com.sugarsense.auth.repository.AuthSessionRepository;
import com.sugarsense.auth.repository.OtpVerificationRepository;
import com.sugarsense.common.exception.ApiException;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class AuthServiceTest {

    private AppUserRepository userRepo;
    private AuthIdentityRepository identityRepo;
    private AuthSessionRepository sessionRepo;
    private OtpVerificationRepository otpRepo;
    private PasswordEncoder passwordEncoder;
    private TokenHashService tokenHashService;
    private JwtService jwtService;
    private OtpSender otpSender;
    private GoogleTokenVerifier googleTokenVerifier;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        userRepo = mock(AppUserRepository.class);
        identityRepo = mock(AuthIdentityRepository.class);
        sessionRepo = mock(AuthSessionRepository.class);
        otpRepo = mock(OtpVerificationRepository.class);
        passwordEncoder = new BCryptPasswordEncoder();
        tokenHashService = new TokenHashService();
        jwtService = new JwtService("unit-test-secret-with-at-least-32-bytes!", 15);
        otpSender = mock(OtpSender.class);
        googleTokenVerifier = new GoogleTokenVerifier("");

        when(userRepo.save(any(AppUser.class))).thenAnswer(inv -> {
            AppUser u = inv.getArgument(0);
            if (u.getId() == null) {
                u.setId(UUID.randomUUID());
            }
            return u;
        });
        when(identityRepo.save(any(AuthIdentity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(sessionRepo.save(any(AuthSession.class))).thenAnswer(inv -> inv.getArgument(0));
        when(otpRepo.save(any(OtpVerification.class))).thenAnswer(inv -> inv.getArgument(0));

        authService = new AuthService(
            userRepo, identityRepo, sessionRepo, otpRepo,
            passwordEncoder, jwtService, tokenHashService, otpSender,
            googleTokenVerifier, 30, 10, 5
        );
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepo.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(new AppUser()));
        ApiException ex = assertThrows(ApiException.class, () ->
            authService.registerWithEmail(new RegisterRequest("user@example.com", "strongPass1", "WEB", null))
        );
        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
    }

    @Test
    void loginRejectsWrongPassword() {
        AppUser user = new AppUser();
        user.setId(UUID.randomUUID());
        user.setEmail("user@example.com");
        user.setPasswordHash(passwordEncoder.encode("correctPass1"));
        user.setAccountStatus("ACTIVE");
        when(userRepo.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(user));

        ApiException ex = assertThrows(ApiException.class, () ->
            authService.loginWithEmail(new LoginRequest("user@example.com", "wrongPass", "WEB", null))
        );
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    @Test
    void guestSessionsAreIsolatedWithDistinctUuids() {
        // Critical Test #2: Guest data must not collide with another user.
        AuthResult guestA = authService.startGuestSession(new GuestRequest("WEB", "Browser A"));
        AuthResult guestB = authService.startGuestSession(new GuestRequest("WEB", "Browser B"));

        assertTrue(guestA.user().isGuest());
        assertTrue(guestB.user().isGuest());
        assertNotEquals(guestA.user().id(), guestB.user().id());
        assertEquals("GUEST", jwtService.parseAccessToken(guestA.accessToken()).role());
    }

    @Test
    void refreshRotatesTokenAndRevokesPreviousSession() {
        // Critical Test #1: Persistent refresh sessions rotate safely.
        UUID userId = UUID.randomUUID();
        String oldRawToken = "old-refresh-token-value";
        AuthSession existing = new AuthSession();
        existing.setUserId(userId);
        existing.setRefreshTokenHash(tokenHashService.sha256Hex(oldRawToken));
        existing.setClientPlatform("WEB");
        existing.setExpiresAt(Instant.now().plusSeconds(3600));

        AppUser user = new AppUser();
        user.setId(userId);
        user.setAccountStatus("ACTIVE");

        when(sessionRepo.findByRefreshTokenHash(tokenHashService.sha256Hex(oldRawToken)))
            .thenReturn(Optional.of(existing));
        when(userRepo.findById(userId)).thenReturn(Optional.of(user));

        AuthResult rotated = authService.refreshSession(oldRawToken);

        assertNotNull(existing.getRevokedAt());
        assertNotEquals(oldRawToken, rotated.refreshToken());
        assertNotNull(rotated.accessToken());
        verify(sessionRepo).save(existing);
    }

    @Test
    void invalidOtpIncrementsAttempts() {
        OtpVerification otp = new OtpVerification();
        otp.setDestination("+919876543210");
        otp.setChannel("SMS");
        otp.setCodeHash(passwordEncoder.encode("123456"));
        otp.setAttempts(0);
        otp.setMaxAttempts(5);
        otp.setExpiresAt(Instant.now().plusSeconds(300));

        when(otpRepo.findTopByDestinationAndChannelAndVerifiedAtIsNullOrderByCreatedAtDesc("+919876543210", "SMS"))
            .thenReturn(Optional.of(otp));

        ApiException ex = assertThrows(ApiException.class, () ->
            authService.verifyPhoneOtp(new OtpVerifyRequest("+919876543210", "000000", "WEB", null))
        );
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
        assertEquals(1, otp.getAttempts());
    }

    @Test
    void logoutRevokesExistingSession() {
        String raw = "active-refresh-token";
        AuthSession session = new AuthSession();
        session.setRefreshTokenHash(tokenHashService.sha256Hex(raw));
        when(sessionRepo.findByRefreshTokenHash(tokenHashService.sha256Hex(raw)))
            .thenReturn(Optional.of(session));

        authService.logout(raw);
        assertNotNull(session.getRevokedAt());
    }
}
