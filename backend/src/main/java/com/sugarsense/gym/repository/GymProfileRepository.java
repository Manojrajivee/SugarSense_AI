package com.sugarsense.gym.repository;

import com.sugarsense.gym.entity.GymProfile;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GymProfileRepository extends JpaRepository<GymProfile, UUID> {
}
