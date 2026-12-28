package com.sugarsense.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public final class AuthDtos {
    private AuthDtos() {}

    public record RegisterRequest(
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8, max = 128) String password,
        String clientPlatform,
        String deviceName
    ) {}

    public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password,
        String clientPlatform,
        String deviceName
    ) {}

    public record OtpRequest(
        @NotBlank
        @Pattern(regexp = "^\\+?[1-9][0-9]{7,14}$", message = "Enter a valid phone number (e.g. +919876543210)")
        String phoneNumber
    ) {}

    public record OtpVerifyRequest(
        @NotBlank
        @Pattern(regexp = "^\\+?[1-9][0-9]{7,14}$", message = "Enter a valid phone number")
        String phoneNumber,
        @NotBlank @Pattern(regexp = "^[0-9]{6}$", message = "OTP must be 6 digits") String code,
        String clientPlatform,
        String deviceName
    ) {}

    public record GoogleAuthRequest(
        @NotBlank String idToken,
        String clientPlatform,
        String deviceName
    ) {}

    public record GuestRequest(
        String clientPlatform,
        String deviceName
    ) {}

    public record RefreshRequest(String refreshToken) {}

    public record LogoutRequest(String refreshToken) {}

    public record UserSummary(
        UUID id,
        String email,
        String phoneNumber,
        String accountStatus,
        boolean isGuest
    ) {}

    public record AuthResult(
        String accessToken,
        long expiresInSeconds,
        String refreshToken,
        UserSummary user
    ) {}

    public record AuthResponse(
        String accessToken,
        long expiresInSeconds,
        String refreshToken,
        UserSummary user
    ) {}

    public record OtpDispatchResponse(
        String destination,
        int expiresInSeconds,
        String deliveryChannel
    ) {}
}
