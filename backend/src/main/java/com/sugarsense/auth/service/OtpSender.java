package com.sugarsense.auth.service;

public interface OtpSender {
    void sendSmsOtp(String phoneNumber, String code, int expiresInMinutes);
}
