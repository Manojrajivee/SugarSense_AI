package com.sugarsense.auth.service;

import com.sugarsense.auth.dto.AuthDtos.AuthResult;
import com.sugarsense.auth.dto.AuthDtos.GoogleAuthRequest;
import com.sugarsense.auth.dto.AuthDtos.GuestRequest;
import com.sugarsense.auth.dto.AuthDtos.LoginRequest;
import com.sugarsense.auth.dto.AuthDtos.OtpDispatchResponse;
import com.sugarsense.auth.dto.AuthDtos.OtpRequest;
import com.sugarsense.auth.dto.AuthDtos.OtpVerifyRequest;
import com.sugarsense.auth.dto.AuthDtos.RegisterRequest;
import com.sugarsense.auth.dto.AuthDtos.UserSummary;
import com.sugarsense.auth.entity.AppUser;
import com.sugarsense.auth.entity.AuthIdentity;
import com.sugarsense.auth.entity.AuthSession;
import com.sugarsense.auth.entity.OtpVerification;
import com.sugarsense.auth.repository.AppUserRepository;
import com.sugarsense.auth.repository.AuthIdentityRepository;
import com.sugarsense.auth.repository.AuthSessionRepository;
import com.sugarsense.auth.repository.OtpVerificationRepository;
import com.sugarsense.common.exception.ApiException;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AppUserRepository userRepository;
    private final AuthIdentityRepository identityRepository;
    private final AuthSessionRepository sessionRepository;
    private final OtpVerificationRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TokenHashService tokenHashService;
    private final OtpSender otpSender;
    private final GoogleTokenVerifier googleTokenVerifier;
    private final long refreshExpiryDays;
    private final int otpExpiryMinutes;
    private final int otpMaxAttempts;

    public AuthService(
        AppUserRepository userRepository,
        AuthIdentityRepository identityRepository,
        AuthSessionRepository sessionRepository,
        OtpVerificationRepository otpRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        TokenHashService tokenHashService,
        OtpSender otpSender,
        GoogleTokenVerifier googleTokenVerifier,
        @Value("${sugarsense.auth.refresh-expiry-days:30}") long refreshExpiryDays,
        @Value("${sugarsense.auth.otp-expiry-minutes:10}") int otpExpiryMinutes,
        @Value("${sugarsense.auth.otp-max-attempts:5}") int otpMaxAttempts
    ) {
        this.userRepository = userRepository;
        this.identityRepository = identityRepository;
        this.sessionRepository = sessionRepository;
        this.otpRepository = otpRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.tokenHashService = tokenHashService;
        this.otpSender = otpSender;
        this.googleTokenVerifier = googleTokenVerifier;
        this.refreshExpiryDays = refreshExpiryDays;
        this.otpExpiryMinutes = otpExpiryMinutes;
        this.otpMaxAttempts = otpMaxAttempts;
    }

    @Transactional
    public AuthResult registerWithEmail(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "EMAIL_ALREADY_REGISTERED",
                "An account with this email already exists."
            );
        }

        AppUser user = new AppUser();
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setAccountStatus("ACTIVE");
        AppUser saved = userRepository.save(user);

        AuthIdentity identity = new AuthIdentity();
        identity.setUserId(saved.getId());
        identity.setProvider("EMAIL");
        identity.setProviderSubject(normalizedEmail);
        identity.setVerified(false);
        identityRepository.save(identity);

        return createSession(saved, normalizePlatform(request.clientPlatform()), request.deviceName());
    }

    @Transactional
    public AuthResult loginWithEmail(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase(Locale.ROOT);
        AppUser user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid email or password."
            ));

        if (!"ACTIVE".equals(user.getAccountStatus()) || user.getPasswordHash() == null) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid email or password."
            );
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid email or password."
            );
        }

        return createSession(user, normalizePlatform(request.clientPlatform()), request.deviceName());
    }

    @Transactional
    public OtpDispatchResponse requestPhoneOtp(OtpRequest request) {
        String phone = normalizePhone(request.phoneNumber());
        String code = tokenHashService.generateSixDigitOtp();

        OtpVerification otp = new OtpVerification();
        userRepository.findByPhoneNumber(phone).ifPresent(u -> otp.setUserId(u.getId()));
        otp.setDestination(phone);
        otp.setChannel("SMS");
        otp.setCodeHash(passwordEncoder.encode(code));
        otp.setMaxAttempts(otpMaxAttempts);
        otp.setExpiresAt(Instant.now().plus(Duration.ofMinutes(otpExpiryMinutes)));
        otpRepository.save(otp);

        otpSender.sendSmsOtp(phone, code, otpExpiryMinutes);

        return new OtpDispatchResponse(phone, otpExpiryMinutes * 60, "SMS");
    }

    @Transactional
    public AuthResult verifyPhoneOtp(OtpVerifyRequest request) {
        String phone = normalizePhone(request.phoneNumber());
        OtpVerification otp = otpRepository
            .findTopByDestinationAndChannelAndVerifiedAtIsNullOrderByCreatedAtDesc(phone, "SMS")
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "OTP_NOT_FOUND",
                "No active OTP request found for this phone number."
            ));

        if (Instant.now().isAfter(otp.getExpiresAt())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "OTP_EXPIRED", "OTP has expired. Request a new code.");
        }

        if (otp.getAttempts() >= otp.getMaxAttempts()) {
            throw new ApiException(
                HttpStatus.TOO_MANY_REQUESTS,
                "OTP_MAX_ATTEMPTS",
                "Too many invalid OTP attempts. Request a new code."
            );
        }

        if (!passwordEncoder.matches(request.code(), otp.getCodeHash())) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpRepository.save(otp);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_OTP", "Incorrect OTP code.");
        }

        otp.setVerifiedAt(Instant.now());
        otpRepository.save(otp);

        AppUser user = userRepository.findByPhoneNumber(phone).orElseGet(() -> {
            AppUser created = new AppUser();
            created.setPhoneNumber(phone);
            created.setAccountStatus("ACTIVE");
            AppUser saved = userRepository.save(created);

            AuthIdentity identity = new AuthIdentity();
            identity.setUserId(saved.getId());
            identity.setProvider("PHONE_OTP");
            identity.setProviderSubject(phone);
            identity.setVerified(true);
            identityRepository.save(identity);
            return saved;
        });

        return createSession(user, normalizePlatform(request.clientPlatform()), request.deviceName());
    }

    @Transactional
    public AuthResult loginWithGoogle(GoogleAuthRequest request) {
        GoogleTokenVerifier.VerifiedGoogleUser verified = googleTokenVerifier.verify(request.idToken());
        Optional<AuthIdentity> existingIdentity =
            identityRepository.findByProviderAndProviderSubject("GOOGLE", verified.subject());

        AppUser user = existingIdentity
            .map(id -> userRepository.findById(id.getUserId()).orElseThrow())
            .orElseGet(() -> {
                AppUser created = new AppUser();
                created.setEmail(verified.email());
                created.setAccountStatus("ACTIVE");
                AppUser saved = userRepository.save(created);

                AuthIdentity identity = new AuthIdentity();
                identity.setUserId(saved.getId());
                identity.setProvider("GOOGLE");
                identity.setProviderSubject(verified.subject());
                identity.setVerified(verified.emailVerified());
                identityRepository.save(identity);
                return saved;
            });

        return createSession(user, normalizePlatform(request.clientPlatform()), request.deviceName());
    }

    @Transactional
    public AuthResult startGuestSession(GuestRequest request) {
        AppUser guest = new AppUser();
        guest.setAccountStatus("GUEST");
        AppUser saved = userRepository.save(guest);

        AuthIdentity identity = new AuthIdentity();
        identity.setUserId(saved.getId());
        identity.setProvider("GUEST");
        identity.setProviderSubject(saved.getId().toString());
        identity.setVerified(false);
        identityRepository.save(identity);

        return createSession(saved, normalizePlatform(request.clientPlatform()), request.deviceName());
    }

    @Transactional
    public AuthResult refreshSession(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "MISSING_REFRESH_TOKEN", "Refresh token is required.");
        }

        String tokenHash = tokenHashService.sha256Hex(rawRefreshToken);
        AuthSession session = sessionRepository.findByRefreshTokenHash(tokenHash)
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_REFRESH_TOKEN",
                "Session is invalid. Please log in again."
            ));

        if (session.getRevokedAt() != null || Instant.now().isAfter(session.getExpiresAt())) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "SESSION_EXPIRED",
                "Session expired. Please log in again."
            );
        }

        AppUser user = userRepository.findById(session.getUserId())
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "USER_NOT_FOUND", "User not found."));

        // Rotate refresh token: revoke previous session before issuing new one.
        session.setRevokedAt(Instant.now());
        sessionRepository.save(session);

        return createSession(user, session.getClientPlatform(), session.getDeviceName());
    }

    @Transactional
    public void logout(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }
        String tokenHash = tokenHashService.sha256Hex(rawRefreshToken);
        sessionRepository.findByRefreshTokenHash(tokenHash).ifPresent(session -> {
            if (session.getRevokedAt() == null) {
                session.setRevokedAt(Instant.now());
                sessionRepository.save(session);
            }
        });
    }

    @Transactional(readOnly = true)
    public UserSummary getCurrentUser(UUID userId) {
        AppUser user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));
        return toSummary(user);
    }

    private AuthResult createSession(AppUser user, String platform, String deviceName) {
        String rawRefresh = tokenHashService.generateOpaqueToken();
        AuthSession session = new AuthSession();
        session.setUserId(user.getId());
        session.setRefreshTokenHash(tokenHashService.sha256Hex(rawRefresh));
        session.setClientPlatform(platform);
        session.setDeviceName(deviceName);
        session.setExpiresAt(Instant.now().plus(Duration.ofDays(refreshExpiryDays)));
        sessionRepository.save(session);

        String role = "GUEST".equals(user.getAccountStatus()) ? "GUEST" : "USER";
        String accessToken = jwtService.issueAccessToken(user.getId(), role);

        return new AuthResult(accessToken, jwtService.getAccessExpirySeconds(), rawRefresh, toSummary(user));
    }

    private UserSummary toSummary(AppUser user) {
        boolean isGuest = "GUEST".equals(user.getAccountStatus());
        return new UserSummary(user.getId(), user.getEmail(), user.getPhoneNumber(), user.getAccountStatus(), isGuest);
    }

    private String normalizePlatform(String value) {
        if (value == null || value.isBlank()) {
            return "WEB";
        }
        String upper = value.trim().toUpperCase(Locale.ROOT);
        if ("ANDROID".equals(upper) || "IOS".equals(upper)) {
            return upper;
        }
        return "WEB";
    }

    private String normalizePhone(String raw) {
        return raw.trim().replaceAll("\\s+", "");
    }
}
