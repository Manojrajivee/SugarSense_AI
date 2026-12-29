package com.sugarsense.gym.entity;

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
@Table(name = "macro_tracking")
public class MacroTracking {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "profile_id", nullable = false)
    private UUID profileId;

    @Column(name = "local_date", nullable = false)
    private LocalDate localDate;

    @Column(name = "timezone", nullable = false, length = 64)
    private String timezone;

    @Column(name = "total_calories", nullable = false, precision = 10, scale = 3)
    private BigDecimal totalCalories = BigDecimal.ZERO;

    @Column(name = "protein_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal proteinG = BigDecimal.ZERO;

    @Column(name = "carbohydrates_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal carbohydratesG = BigDecimal.ZERO;

    @Column(name = "fat_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal fatG = BigDecimal.ZERO;

    @Column(name = "total_sugar_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal totalSugarG = BigDecimal.ZERO;

    @Column(name = "added_sugar_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal addedSugarG = BigDecimal.ZERO;

    @Column(name = "free_sugar_g", nullable = false, precision = 10, scale = 3)
    private BigDecimal freeSugarG = BigDecimal.ZERO;

    @Column(name = "unknown_macro_items", nullable = false)
    private int unknownMacroItems;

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
    public BigDecimal getTotalCalories() { return totalCalories; }
    public void setTotalCalories(BigDecimal totalCalories) { this.totalCalories = totalCalories; }
    public BigDecimal getProteinG() { return proteinG; }
    public void setProteinG(BigDecimal proteinG) { this.proteinG = proteinG; }
    public BigDecimal getCarbohydratesG() { return carbohydratesG; }
    public void setCarbohydratesG(BigDecimal carbohydratesG) { this.carbohydratesG = carbohydratesG; }
    public BigDecimal getFatG() { return fatG; }
    public void setFatG(BigDecimal fatG) { this.fatG = fatG; }
    public BigDecimal getTotalSugarG() { return totalSugarG; }
    public void setTotalSugarG(BigDecimal totalSugarG) { this.totalSugarG = totalSugarG; }
    public BigDecimal getAddedSugarG() { return addedSugarG; }
    public void setAddedSugarG(BigDecimal addedSugarG) { this.addedSugarG = addedSugarG; }
    public BigDecimal getFreeSugarG() { return freeSugarG; }
    public void setFreeSugarG(BigDecimal freeSugarG) { this.freeSugarG = freeSugarG; }
    public int getUnknownMacroItems() { return unknownMacroItems; }
    public void setUnknownMacroItems(int unknownMacroItems) { this.unknownMacroItems = unknownMacroItems; }
    public Instant getUpdatedAt() { return updatedAt; }
}
