package com.sugarsense.scanner.service;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.food.dto.FoodDtos.CreateFoodRequest;
import com.sugarsense.food.dto.FoodDtos.FoodProductView;
import com.sugarsense.food.service.FoodService;
import com.sugarsense.scanner.dto.ScanDtos.ConfirmOcrScanRequest;
import com.sugarsense.scanner.dto.ScanDtos.ConfirmOcrScanResponse;
import com.sugarsense.scanner.dto.ScanDtos.ParseOcrRequest;
import com.sugarsense.scanner.dto.ScanDtos.ParseOcrResponse;
import com.sugarsense.scanner.dto.ScanDtos.ParsedNutritionFields;
import com.sugarsense.scanner.dto.ScanDtos.ScanHistoryItem;
import com.sugarsense.scanner.entity.FoodScan;
import com.sugarsense.scanner.repository.FoodScanRepository;
import com.sugarsense.user.entity.UserProfile;
import com.sugarsense.user.repository.UserProfileRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ScanService {

    private final NutritionLabelParser parser;
    private final FoodScanRepository scanRepository;
    private final UserProfileRepository profileRepository;
    private final FoodService foodService;

    public ScanService(
        NutritionLabelParser parser,
        FoodScanRepository scanRepository,
        UserProfileRepository profileRepository,
        FoodService foodService
    ) {
        this.parser = parser;
        this.scanRepository = scanRepository;
        this.profileRepository = profileRepository;
        this.foodService = foodService;
    }

    @Transactional
    public ParseOcrResponse parseOcr(UUID userId, ParseOcrRequest request) {
        UserProfile profile = requirePrimaryProfile(userId);
        ParsedNutritionFields extracted = parser.parse(request.rawOcrText());

        boolean needsConfirmation = !extracted.warnings().isEmpty()
            || extracted.totalSugarG() == null
            || (extracted.addedSugarG() == null && extracted.freeSugarG() == null);

        String resolutionStatus = needsConfirmation ? "NEEDS_USER_CONFIRMATION" : "VERIFIED";

        FoodScan scan = new FoodScan();
        scan.setProfileId(profile.getId());
        scan.setScanMethod("CAMERA_OCR");
        scan.setRawBarcode(blankToNull(request.barcodeHint()));
        scan.setRawOcrText(request.rawOcrText());
        scan.setResolutionStatus(resolutionStatus);
        FoodScan saved = scanRepository.save(scan);

        // Critical Test #3: OCR scanning never auto-logs consumption.
        return new ParseOcrResponse(saved.getId(), resolutionStatus, needsConfirmation, false, extracted);
    }

    @Transactional
    public ConfirmOcrScanResponse confirmOcrScan(UUID userId, ConfirmOcrScanRequest request) {
        UserProfile profile = requirePrimaryProfile(userId);

        FoodProductView product = foodService.createUserFood(
            userId,
            new CreateFoodRequest(
                request.barcode(),
                request.productName(),
                request.brand(),
                null,
                "IN",
                request.basisQuantity(),
                request.basisUnit(),
                request.servingSize(),
                request.servingUnit(),
                request.energyKcal(),
                request.totalSugarG(),
                request.addedSugarG(),
                request.freeSugarG(),
                request.proteinG(),
                request.carbohydratesG(),
                request.fatG()
            )
        );

        UUID linkedScanId = null;
        if (request.scanId() != null) {
            FoodScan scan = scanRepository.findByIdAndProfileId(request.scanId(), profile.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "SCAN_NOT_FOUND", "Scan record not found."));
            scan.setProductId(product.id());
            scan.setResolutionStatus("VERIFIED");
            scanRepository.save(scan);
            linkedScanId = scan.getId();
        }

        return new ConfirmOcrScanResponse(linkedScanId, false, product);
    }

    @Transactional(readOnly = true)
    public List<ScanHistoryItem> getMyScanHistory(UUID userId) {
        UserProfile profile = requirePrimaryProfile(userId);
        return scanRepository.findTop20ByProfileIdOrderByCreatedAtDesc(profile.getId())
            .stream()
            .map(s -> new ScanHistoryItem(
                s.getId(),
                s.getProductId(),
                s.getScanMethod(),
                s.getRawBarcode(),
                s.getResolutionStatus(),
                s.getCreatedAt()
            ))
            .toList();
    }

    private UserProfile requirePrimaryProfile(UUID userId) {
        return profileRepository.findByUserIdAndPrimaryTrue(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "PROFILE_NOT_COMPLETED",
                "Complete profile onboarding before saving scans."
            ));
    }

    private String blankToNull(String value) {
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
