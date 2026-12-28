package com.sugarsense.auth.controller;

import com.sugarsense.auth.dto.AuthDtos.AuthResponse;
import com.sugarsense.auth.dto.AuthDtos.AuthResult;
import com.sugarsense.auth.dto.AuthDtos.GoogleAuthRequest;
import com.sugarsense.auth.dto.AuthDtos.GuestRequest;
import com.sugarsense.auth.dto.AuthDtos.LoginRequest;
import com.sugarsense.auth.dto.AuthDtos.LogoutRequest;
import com.sugarsense.auth.dto.AuthDtos.OtpDispatchResponse;
import com.sugarsense.auth.dto.AuthDtos.OtpRequest;
import com.sugarsense.auth.dto.AuthDtos.OtpVerifyRequest;
import com.sugarsense.auth.dto.AuthDtos.RefreshRequest;
import com.sugarsense.auth.dto.AuthDtos.RegisterRequest;
import com.sugarsense.auth.dto.AuthDtos.UserSummary;
import com.sugarsense.auth.service.AuthService;
import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private static final String REFRESH_COOKIE_NAME = "ss_refresh_token";

    private final AuthService authService;
    private final boolean cookieSecure;
    private final long refreshExpiryDays;

    public AuthController(
        AuthService authService,
        @Value("${sugarsense.auth.cookie-secure:false}") boolean cookieSecure,
        @Value("${sugarsense.auth.refresh-expiry-days:30}") long refreshExpiryDays
    ) {
        this.authService = authService;
        this.cookieSecure = cookieSecure;
        this.refreshExpiryDays = refreshExpiryDays;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
        @Valid @RequestBody RegisterRequest request,
        @RequestHeader(value = "X-Client-Platform", required = false) String platform
    ) {
        var req = new RegisterRequest(
            request.email(),
            request.password(),
            request.clientPlatform() != null ? request.clientPlatform() : platform,
            request.deviceName()
        );
        return buildAuthResponse(HttpStatus.CREATED, authService.registerWithEmail(req), platform);
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
        @Valid @RequestBody LoginRequest request,
        @RequestHeader(value = "X-Client-Platform", required = false) String platform
    ) {
        var req = new LoginRequest(
            request.email(),
            request.password(),
            request.clientPlatform() != null ? request.clientPlatform() : platform,
            request.deviceName()
        );
        return buildAuthResponse(HttpStatus.OK, authService.loginWithEmail(req), platform);
    }

    @PostMapping("/otp/request")
    public ResponseEntity<ApiResponse<OtpDispatchResponse>> requestOtp(
        @Valid @RequestBody OtpRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(authService.requestPhoneOtp(request)));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyOtp(
        @Valid @RequestBody OtpVerifyRequest request,
        @RequestHeader(value = "X-Client-Platform", required = false) String platform
    ) {
        var req = new OtpVerifyRequest(
            request.phoneNumber(),
            request.code(),
            request.clientPlatform() != null ? request.clientPlatform() : platform,
            request.deviceName()
        );
        return buildAuthResponse(HttpStatus.OK, authService.verifyPhoneOtp(req), platform);
    }

    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponse>> google(
        @Valid @RequestBody GoogleAuthRequest request,
        @RequestHeader(value = "X-Client-Platform", required = false) String platform
    ) {
        var req = new GoogleAuthRequest(
            request.idToken(),
            request.clientPlatform() != null ? request.clientPlatform() : platform,
            request.deviceName()
        );
        return buildAuthResponse(HttpStatus.OK, authService.loginWithGoogle(req), platform);
    }

    @PostMapping("/guest")
    public ResponseEntity<ApiResponse<AuthResponse>> guest(
        @RequestBody(required = false) GuestRequest request,
        @RequestHeader(value = "X-Client-Platform", required = false) String platform
    ) {
        String resolvedPlatform = request != null && request.clientPlatform() != null
            ? request.clientPlatform()
            : platform;
        String deviceName = request != null ? request.deviceName() : null;
        return buildAuthResponse(
            HttpStatus.CREATED,
            authService.startGuestSession(new GuestRequest(resolvedPlatform, deviceName)),
            platform
        );
    }

    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<AuthResponse>> refresh(
        @RequestBody(required = false) RefreshRequest body,
        HttpServletRequest httpRequest,
        @RequestHeader(value = "X-Client-Platform", required = false) String platform
    ) {
        String rawToken = resolveRefreshToken(body != null ? body.refreshToken() : null, httpRequest);
        return buildAuthResponse(HttpStatus.OK, authService.refreshSession(rawToken), platform);
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
        @RequestBody(required = false) LogoutRequest body,
        HttpServletRequest httpRequest
    ) {
        String rawToken = resolveRefreshToken(body != null ? body.refreshToken() : null, httpRequest);
        authService.logout(rawToken);
        ResponseCookie clearCookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
            .httpOnly(true)
            .secure(cookieSecure)
            .sameSite("Lax")
            .path("/api/v1/auth")
            .maxAge(0)
            .build();
        return ResponseEntity.ok()
            .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
            .body(ApiResponse.ok(null));
    }

    @GetMapping("/me")
    public ApiResponse<UserSummary> me(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return ApiResponse.ok(authService.getCurrentUser(userId));
    }

    private ResponseEntity<ApiResponse<AuthResponse>> buildAuthResponse(
        HttpStatus status,
        AuthResult result,
        String platformHeader
    ) {
        boolean isWeb = platformHeader == null || "WEB".equalsIgnoreCase(platformHeader);
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, result.refreshToken())
            .httpOnly(true)
            .secure(cookieSecure)
            .sameSite("Lax")
            .path("/api/v1/auth")
            .maxAge(Duration.ofDays(refreshExpiryDays))
            .build();

        // Web receives refresh token strictly via HttpOnly cookie; mobile/API gets it in body.
        String bodyRefresh = isWeb ? null : result.refreshToken();
        AuthResponse payload = new AuthResponse(
            result.accessToken(),
            result.expiresInSeconds(),
            bodyRefresh,
            result.user()
        );

        return ResponseEntity.status(status)
            .header(HttpHeaders.SET_COOKIE, cookie.toString())
            .body(ApiResponse.ok(payload));
    }

    private String resolveRefreshToken(String bodyToken, HttpServletRequest request) {
        if (bodyToken != null && !bodyToken.isBlank()) {
            return bodyToken;
        }
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if (REFRESH_COOKIE_NAME.equals(cookie.getName())) {
                    return cookie.getValue();
                }
            }
        }
        return null;
    }
}
