package com.sugarsense.scanner.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.sugarsense.food.service.FoodService;
import com.sugarsense.scanner.dto.ScanDtos.ParseOcrRequest;
import com.sugarsense.scanner.dto.ScanDtos.ParseOcrResponse;
import com.sugarsense.scanner.entity.FoodScan;
import com.sugarsense.scanner.repository.FoodScanRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ScanServiceTest {

    @Test
    void parseOcrNeverAutoLogsAndFlagsMissingAddedSugar() {
        UUID userId = UUID.randomUUID();
        UserProfile profile = new UserProfile();
        profile.setId(UUID.randomUUID());
        profile.setUserId(userId);

        FoodScanRepository scanRepo = mock(FoodScanRepository.class);
        UserProfileRepository profileRepo = mock(UserProfileRepository.class);
        FoodService foodService = mock(FoodService.class);

        when(profileRepo.findByUserIdAndPrimaryTrue(userId)).thenReturn(Optional.of(profile));
        when(scanRepo.save(any(FoodScan.class))).thenAnswer(inv -> {
            FoodScan s = inv.getArgument(0);
            s.setId(UUID.randomUUID());
            return s;
        });

        ScanService service = new ScanService(new NutritionLabelParser(), scanRepo, profileRepo, foodService);
        ParseOcrResponse res = service.parseOcr(userId, new ParseOcrRequest("Per 100 g\nTotal Sugars: 12 g", null));

        assertFalse(res.autoLogged());
        assertTrue(res.needsUserConfirmation());
        assertEquals("NEEDS_USER_CONFIRMATION", res.resolutionStatus());
    }
}
