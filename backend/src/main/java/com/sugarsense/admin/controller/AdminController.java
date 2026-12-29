package com.sugarsense.admin.controller;

import com.sugarsense.admin.entity.AuditEvent;
import com.sugarsense.admin.repository.AuditEventRepository;
import com.sugarsense.common.response.ApiResponse;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AuditEventRepository auditEventRepository;

    public AdminController(AuditEventRepository auditEventRepository) {
        this.auditEventRepository = auditEventRepository;
    }

    @GetMapping("/audit-events")
    public ApiResponse<List<AuditEvent>> listAuditEvents() {
        return ApiResponse.ok(auditEventRepository.findTop50ByOrderByCreatedAtDesc());
    }
}
