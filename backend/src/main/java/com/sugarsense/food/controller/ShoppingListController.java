package com.sugarsense.food.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.food.entity.ShoppingListItem;
import com.sugarsense.food.repository.ShoppingListItemRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/shopping-list")
public class ShoppingListController {

    private final ShoppingListItemRepository repo;
    private final UserProfileRepository profileRepo;

    public ShoppingListController(ShoppingListItemRepository repo, UserProfileRepository profileRepo) {
        this.repo = repo;
        this.profileRepo = profileRepo;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ApiResponse<List<ShoppingListItem>> list(Authentication auth) {
        return ApiResponse.ok(repo.findByProfileIdOrderByCreatedAtDesc(requireProfile(auth).getId()));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<ApiResponse<ShoppingListItem>> add(
        Authentication auth,
        @Valid @RequestBody AddItemRequest req
    ) {
        UserProfile profile = requireProfile(auth);
        ShoppingListItem item = new ShoppingListItem();
        item.setProfileId(profile.getId());
        item.setProductId(req.productId());
        item.setItemName(req.itemName().trim());
        item.setNotes(req.notes() != null && !req.notes().isBlank() ? req.notes().trim() : null);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(repo.save(item)));
    }

    @PatchMapping("/{id}")
    @Transactional
    public ApiResponse<ShoppingListItem> toggle(
        Authentication auth,
        @PathVariable UUID id,
        @RequestBody ToggleItemRequest req
    ) {
        UserProfile profile = requireProfile(auth);
        ShoppingListItem item = repo.findByIdAndProfileId(id, profile.getId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ITEM_NOT_FOUND", "Shopping item not found."));
        item.setChecked(req.checked());
        return ApiResponse.ok(repo.save(item));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ApiResponse<Void> remove(Authentication auth, @PathVariable UUID id) {
        UserProfile profile = requireProfile(auth);
        ShoppingListItem item = repo.findByIdAndProfileId(id, profile.getId())
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "ITEM_NOT_FOUND", "Shopping item not found."));
        repo.delete(item);
        return ApiResponse.ok(null);
    }

    private UserProfile requireProfile(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return profileRepo.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "PROFILE_NOT_COMPLETED", "Complete onboarding first."));
    }

    public record AddItemRequest(UUID productId, @NotBlank @Size(max = 255) String itemName, @Size(max = 300) String notes) {}
    public record ToggleItemRequest(boolean checked) {}
}
