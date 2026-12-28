package com.sugarsense.common.response;

import java.time.Instant;
import java.util.Map;

public record ApiResponse<T>(
    boolean success,
    T data,
    Map<String, Object> meta,
    ApiError error
) {
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, Map.of("timestamp", Instant.now().toString()), null);
    }

    public static <T> ApiResponse<T> fail(String code, String message) {
        return new ApiResponse<>(false, null, Map.of("timestamp", Instant.now().toString()), new ApiError(code, message));
    }

    public record ApiError(String code, String message) {}
}
