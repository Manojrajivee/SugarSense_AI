package com.sugarsense.gym.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "gym_profiles")
public class GymProfile {

    @Id
    @Column(name = "profile_id")
    private UUID profileId;

    @Column(name = "fitness_goal", nullable = false, length = 30)
    private String fitnessGoal = "MAINTENANCE";

    @Column(name = "target_calories", precision = 10, scale = 2)
    private BigDecimal targetCalories;

    @Column(name = "target_protein_g", precision = 10, scale = 2)
    private BigDecimal targetProteinG;

    @Column(name = "target_carbs_g", precision = 10, scale = 2)
    private BigDecimal targetCarbsG;

    @Column(name = "target_fat_g", precision = 10, scale = 2)
    private BigDecimal targetFatG;

    @Column(name = "target_sugar_g", precision = 10, scale = 2)
    private BigDecimal targetSugarG;

    @Column(name = "is_enabled", nullable = false)
    private boolean enabled = true;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        this.updatedAt = Instant.now();
    }

    public UUID getProfileId() { return profileId; }
    public void setProfileId(UUID profileId) { this.profileId = profileId; }
    public String getFitnessGoal() { return fitnessGoal; }
    public void setFitnessGoal(String fitnessGoal) { this.fitnessGoal = fitnessGoal; }
    public BigDecimal getTargetCalories() { return targetCalories; }
    public void setTargetCalories(BigDecimal targetCalories) { this.targetCalories = targetCalories; }
    public BigDecimal getTargetProteinG() { return targetProteinG; }
    public void setTargetProteinG(BigDecimal targetProteinG) { this.targetProteinG = targetProteinG; }
    public BigDecimal getTargetCarbsG() { return targetCarbsG; }
    public void setTargetCarbsG(BigDecimal targetCarbsG) { this.targetCarbsG = targetCarbsG; }
    public BigDecimal getTargetFatG() { return targetFatG; }
    public void setTargetFatG(BigDecimal targetFatG) { this.targetFatG = targetFatG; }
    public BigDecimal getTargetSugarG() { return targetSugarG; }
    public void setTargetSugarG(BigDecimal targetSugarG) { this.targetSugarG = targetSugarG; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public Instant getUpdatedAt() { return updatedAt; }
}
