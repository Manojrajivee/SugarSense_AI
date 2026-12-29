package com.sugarsense.guidelines.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "guideline_rules")
public class GuidelineRule {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "guideline_id", nullable = false)
    private UUID guidelineId;

    @Column(name = "age_category", nullable = false, length = 40)
    private String ageCategory;

    @Column(name = "sugar_type", nullable = false, length = 30)
    private String sugarType;

    @Column(name = "recommendation_type", nullable = false, length = 30)
    private String recommendationType;

    @Column(name = "percent_of_energy", precision = 5, scale = 2)
    private BigDecimal percentOfEnergy;

    @Column(name = "fixed_max_g", precision = 10, scale = 3)
    private BigDecimal fixedMaxG;

    @Column(name = "requires_energy_ref", nullable = false)
    private boolean requiresEnergyRef = true;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getGuidelineId() { return guidelineId; }
    public void setGuidelineId(UUID guidelineId) { this.guidelineId = guidelineId; }
    public String getAgeCategory() { return ageCategory; }
    public void setAgeCategory(String ageCategory) { this.ageCategory = ageCategory; }
    public String getSugarType() { return sugarType; }
    public void setSugarType(String sugarType) { this.sugarType = sugarType; }
    public String getRecommendationType() { return recommendationType; }
    public void setRecommendationType(String recommendationType) { this.recommendationType = recommendationType; }
    public BigDecimal getPercentOfEnergy() { return percentOfEnergy; }
    public void setPercentOfEnergy(BigDecimal percentOfEnergy) { this.percentOfEnergy = percentOfEnergy; }
    public BigDecimal getFixedMaxG() { return fixedMaxG; }
    public void setFixedMaxG(BigDecimal fixedMaxG) { this.fixedMaxG = fixedMaxG; }
    public boolean isRequiresEnergyRef() { return requiresEnergyRef; }
    public void setRequiresEnergyRef(boolean requiresEnergyRef) { this.requiresEnergyRef = requiresEnergyRef; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public Instant getCreatedAt() { return createdAt; }
}
