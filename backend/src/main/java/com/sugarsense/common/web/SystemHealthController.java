package com.sugarsense.common.web;

import com.sugarsense.common.response.ApiResponse;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/system")
public class SystemHealthController {

    @GetMapping("/health")
    public ApiResponse<Map<String, String>> health() {
        return ApiResponse.ok(Map.of(
            "service", "sugarsense-backend",
            "status", "UP",
            "version", "0.1.0",
            "stage", "week-1-foundation"
        ));
    }
}
