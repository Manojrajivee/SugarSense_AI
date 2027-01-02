package com.sugarsense.food.repository;

import com.sugarsense.food.entity.UserFavourite;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserFavouriteRepository extends JpaRepository<UserFavourite, UUID> {
    List<UserFavourite> findTop30ByProfileIdOrderByCreatedAtDesc(UUID profileId);
    Optional<UserFavourite> findByProfileIdAndProductId(UUID profileId, UUID productId);
}
