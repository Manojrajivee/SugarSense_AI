package com.sugarsense.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

@Component
public class DevConsoleOtpSender implements OtpSender {

    private static final Logger log = LoggerFactory.getLogger(DevConsoleOtpSender.class);
    private final Environment environment;

    public DevConsoleOtpSender(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void sendSmsOtp(String phoneNumber, String code, int expiresInMinutes) {
        if (environment.acceptsProfiles(Profiles.of("dev", "test"))) {
            log.info("[DEV OTP] destination={} code={} expiresInMinutes={}", phoneNumber, code, expiresInMinutes);
        } else {
            log.warn("No production SMS OTP provider configured for destination={}", maskPhone(phoneNumber));
        }
    }

    private String maskPhone(String phone) {
        if (phone == null || phone.length() < 4) {
            return "***";
        }
        return "***" + phone.substring(phone.length() - 4);
    }
}
