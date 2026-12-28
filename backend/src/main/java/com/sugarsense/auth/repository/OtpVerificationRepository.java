package com.sugarsense.auth.repository;

import com.sugarsense.auth.entity.OtpVerification;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpVerificationRepository extends JpaRepository<OtpVerification, UUID> {
    Optional<OtpVerification> findTopByDestinationAndChannelAndVerifiedAtIsNullOrderByCreatedAtDesc(
        String destination,
        String channel
    );
}
