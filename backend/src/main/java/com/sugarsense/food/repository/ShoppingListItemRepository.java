package com.sugarsense.food.repository;

import com.sugarsense.food.entity.ShoppingListItem;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShoppingListItemRepository extends JpaRepository<ShoppingListItem, UUID> {
    List<ShoppingListItem> findByProfileIdOrderByCreatedAtDesc(UUID profileId);
    Optional<ShoppingListItem> findByIdAndProfileId(UUID id, UUID profileId);
}
