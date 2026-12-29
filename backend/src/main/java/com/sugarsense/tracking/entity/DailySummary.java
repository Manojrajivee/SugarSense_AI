package com.sugarsense.tracking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "daily_summaries")
public class DailySummary {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "profile_id", nullable = false)
    private UUID profileId;

    @Column(name = "local_date", nullable = false)
    private LocalDate localDate;

    @Column(name = "timezone", nullable = false, length = 64)
    private String timezone;

    @Column(name = "guideline_rule_id")
    private UUID guidelineRuleId;

    @Column(name = "total_sugar_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal totalSugarG = BigDecimal.ZERO;

    @Column(name = "added_sugar_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal addedSugarG = BigDecimal.ZERO;

    @Column(name = "free_sugar_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal freeSugarG = BigDecimal.ZERO;

    @Column(name = "guideline_max_g", precision = 10, scale = 3)
    private BigDecimal guidelineMaxG;

    @Column(name = "unknown_sugar_items", nullable = false)
    private int unknownSugarItems;

    @Column(name = "logged_items_count", nullable = false)
    private int loggedItemsCount;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getProfileId() { return profileId; }
    public void setProfileId(UUID profileId) { this.profileId = profileId; }
    public LocalDate getLocalDate() { return localDate; }
    public void setLocalDate(LocalDate localDate) { this.localDate = localDate; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public UUID getGuidelineRuleId() { return guidelineRuleId; }
    public void setGuidelineRuleId(UUID guidelineRuleId) { this.guidelineRuleId = guidelineRuleId; }
    public BigDecimal getTotalSugarG() { return totalSugarG; }
    public void setTotalSugarG(BigDecimal totalSugarG) { this.totalSugarG = totalSugarG; }
    public BigDecimal getAddedSugarG() { return addedSugarG; }
    public void setAddedSugarG(BigDecimal addedSugarG) { this.addedSugarG = addedSugarG; }
    public BigDecimal getFreeSugarG() { return freeSugarG; }
    public void setFreeSugarG(BigDecimal freeSugarG) { this.freeSugarG = freeSugarG; }
    public BigDecimal getGuidelineMaxG() { return guidelineMaxG; }
    public void setGuidelineMaxG(BigDecimal guidelineMaxG) { this.guidelineMaxG = guidelineMaxG; }
    public int getUnknownSugarItems() { return unknownSugarItems; }
    public void setUnknownSugarItems(int unknownSugarItems) { this.unknownSugarItems = unknownSugarItems; }
    public int getLoggedItemsCount() { return loggedItemsCount; }
    public void setLoggedItemsCount(int loggedItemsCount) { this.loggedItemsCount = loggedItemsCount; }
    public Instant getUpdatedAt() { return updatedAt; }
}
