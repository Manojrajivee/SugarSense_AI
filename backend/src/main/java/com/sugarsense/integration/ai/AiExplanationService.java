package com.sugarsense.integration.ai;

import com.sugarsense.tracking.dto.TrackingDtos.DailySummaryView;
import com.sugarsense.tracking.service.DailyTrackingService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Grounded read-only AI Explanation Service.
 * Hard rule: receives ONLY deterministic backend facts and can NEVER invent
 * or estimate missing nutrition values.
 */
@Service
public class AiExplanationService {

    private final DailyTrackingService trackingService;

    public AiExplanationService(DailyTrackingService trackingService) {
        this.trackingService = trackingService;
    }

    public ExplanationResponse explainDailySummary(UUID userId, LocalDate date, String language) {
        DailySummaryView summary = trackingService.getSummaryForDate(userId, date);
        return buildGroundedExplanation(summary, language);
    }

    public ExplanationResponse buildGroundedExplanation(DailySummaryView summary, String language) {
        boolean isTamil = "ta".equalsIgnoreCase(language);

        String message;
        if (summary.loggedItemsCount() == 0) {
            message = isTamil
                ? "இன்று எந்த உணவும் பதிவாகவில்லை. ஸ்கேன் செய்வது தானாகப் பதிவாகாது — நீங்கள் உறுதிப்படுத்திய பின்னரே சர்க்கரை மீட்டர்கள் புதுப்பிக்கப்படும்."
                : "No foods have been logged for this date yet. Scanning never adds sugar automatically — meters update only after you confirm consumption.";
        } else {
            BigDecimal total = summary.totalSugarG();
            BigDecimal added = summary.addedSugarG();
            BigDecimal maxG = summary.guidelineMaxG();
            StringBuilder sb = new StringBuilder();

            if (isTamil) {
                sb.append("பதிவான ").append(summary.loggedItemsCount())
                    .append(" உணவுகளில் மொத்த சர்க்கரை ").append(total.stripTrailingZeros().toPlainString())
                    .append(" கி மற்றும் அறியப்பட்ட சேர்க்கப்பட்ட சர்க்கரை ")
                    .append(added.stripTrailingZeros().toPlainString()).append(" கி.");
                if (maxG != null) {
                    sb.append(" வழிகாட்டுதல் வரம்பு: ").append(maxG.stripTrailingZeros().toPlainString()).append(" கி");
                    if (summary.guidelineSource() != null) {
                        sb.append(" (").append(summary.guidelineSource()).append(" ").append(summary.guidelineVersion() != null ? summary.guidelineVersion() : "").append(")");
                    }
                    sb.append(".");
                }
                if (summary.unknownSugarItems() > 0) {
                    sb.append(" கவனிக்கவும்: ").append(summary.unknownSugarItems())
                        .append(" உணவு(கள்) சேர்க்கப்பட்ட/தனியான சர்க்கரை மதிப்பு தெரியாது (Unknown). AI எண்களைக் கணிக்காது; தயவுசெய்து பாக்கெட் லேபிளைச் சரிபார்க்கவும்.");
                }
            } else {
                sb.append("Across ").append(summary.loggedItemsCount())
                    .append(" logged item(s), Total Sugar is ").append(total.stripTrailingZeros().toPlainString())
                    .append(" g and known Added Sugar is ").append(added.stripTrailingZeros().toPlainString()).append(" g.");
                if (maxG != null) {
                    sb.append(" Applicable guideline reference: ").append(maxG.stripTrailingZeros().toPlainString()).append(" g");
                    if (summary.guidelineSource() != null) {
                        sb.append(" (").append(summary.guidelineSource()).append(" ").append(summary.guidelineVersion() != null ? summary.guidelineVersion() : "").append(")");
                    }
                    sb.append(".");
                }
                if (summary.unknownSugarItems() > 0) {
                    sb.append(" Note: ").append(summary.unknownSugarItems())
                        .append(" item(s) have Unknown added/free sugar. SugarSense AI does not guess missing values — please verify the physical label.");
                }
            }
            message = sb.toString();
        }

        return new ExplanationResponse(
            summary.localDate(),
            isTamil ? "ta" : "en",
            "GROUNDED_RULE_BASED",
            summary.unknownSugarItems() > 0,
            summary.guidelineSource(),
            summary.guidelineVersion(),
            message
        );
    }

    public record ExplanationResponse(
        LocalDate localDate,
        String language,
        String engineMode,
        boolean containsUnknownValues,
        String guidelineSource,
        String guidelineVersion,
        String explanation
    ) {}
}
