package com.sugarsense.integration.ai;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import com.sugarsense.tracking.dto.TrackingDtos.DailySummaryView;
import com.sugarsense.tracking.service.DailyTrackingService;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class AiExplanationServiceTest {

    private final AiExplanationService service = new AiExplanationService(mock(DailyTrackingService.class));

    @Test
    void explicitlyFlagsUnknownValuesInsteadOfGuessing() {
        DailySummaryView summary = new DailySummaryView(
            LocalDate.of(2026, 12, 29),
            "Asia/Kolkata",
            new BigDecimal("18.5"),
            BigDecimal.ZERO,
            BigDecimal.ZERO,
            new BigDecimal("50"),
            1,
            2,
            "WHO",
            "2015"
        );

        var en = service.buildGroundedExplanation(summary, "en");
        assertTrue(en.containsUnknownValues());
        assertTrue(en.explanation().contains("Unknown"));
        assertTrue(en.explanation().contains("18.5 g"));

        var ta = service.buildGroundedExplanation(summary, "ta");
        assertTrue(ta.containsUnknownValues());
        assertTrue(ta.explanation().contains("Unknown"));
        assertFalse(ta.explanation().isBlank());
    }
}
