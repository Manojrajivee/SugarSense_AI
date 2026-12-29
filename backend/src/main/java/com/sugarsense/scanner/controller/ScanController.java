package com.sugarsense.scanner.controller;

import com.sugarsense.common.exception.ApiException;
import com.sugarsense.common.response.ApiResponse;
import com.sugarsense.scanner.dto.ScanDtos.ConfirmOcrScanRequest;
import com.sugarsense.scanner.dto.ScanDtos.ConfirmOcrScanResponse;
import com.sugarsense.scanner.dto.ScanDtos.ParseOcrRequest;
import com.sugarsense.scanner.dto.ScanDtos.ParseOcrResponse;
import com.sugarsense.scanner.dto.ScanDtos.ScanHistoryItem;
import com.sugarsense.scanner.service.ScanService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/scans")
public class ScanController {

    private final ScanService scanService;

    public ScanController(ScanService scanService) {
        this.scanService = scanService;
    }

    @PostMapping("/ocr/parse")
    public ApiResponse<ParseOcrResponse> parseOcr(
        Authentication authentication,
        @Valid @RequestBody ParseOcrRequest request
    ) {
        return ApiResponse.ok(scanService.parseOcr(requireUserId(authentication), request));
    }

    @PostMapping("/ocr/confirm")
    public ResponseEntity<ApiResponse<ConfirmOcrScanResponse>> confirmOcr(
        Authentication authentication,
        @Valid @RequestBody ConfirmOcrScanRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok(scanService.confirmOcrScan(requireUserId(authentication), request)));
    }

    @GetMapping("/history")
    public ApiResponse<List<ScanHistoryItem>> history(Authentication authentication) {
        return ApiResponse.ok(scanService.getMyScanHistory(requireUserId(authentication)));
    }

    private UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UUID userId)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Authentication required.");
        }
        return userId;
    }
}
