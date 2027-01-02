package com.sugarsense.food.entity;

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
import java.util.UUID;

@Entity
@Table(name = "nutrition_facts")
public class NutritionFact {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "product_id", nullable = false)
    private UUID productId;

    @Column(name = "basis_quantity", nullable = false, precision = 10, scale = 3)
    private BigDecimal basisQuantity = new BigDecimal("100.000");

    @Column(name = "basis_unit", nullable = false, length = 10)
    private String basisUnit = "g";

    @Column(name = "serving_size", precision = 10, scale = 3)
    private BigDecimal servingSize;

    @Column(name = "serving_unit", length = 10)
    private String servingUnit;

    @Column(name = "energy_kcal", precision = 10, scale = 3)
    private BigDecimal energyKcal;

    // Nullable by design: NULL means Unknown, never 0.
    @Column(name = "total_sugar_g", precision = 10, scale = 3)
    private BigDecimal totalSugarG;

    @Column(name = "added_sugar_g", precision = 10, scale = 3)
    private BigDecimal addedSugarG;

    @Column(name = "free_sugar_g", precision = 10, scale = 3)
    private BigDecimal freeSugarG;

    @Column(name = "protein_g", precision = 10, scale = 3)
    private BigDecimal proteinG;

    @Column(name = "carbohydrates_g", precision = 10, scale = 3)
    private BigDecimal carbohydratesG;

    @Column(name = "fat_g", precision = 10, scale = 3)
    private BigDecimal fatG;

    @Column(name = "saturated_fat_g", precision = 10, scale = 3)
    private BigDecimal saturatedFatG;

    @Column(name = "trans_fat_g", precision = 10, scale = 3)
    private BigDecimal transFatG;

    @Column(name = "sodium_mg", precision = 10, scale = 3)
    private BigDecimal sodiumMg;

    @Column(name = "printed_added_sugar_rda_pct", precision = 6, scale = 2)
    private BigDecimal printedAddedSugarRdaPct;

    @Column(name = "data_source", nullable = false, length = 100)
    private String dataSource;

    @Column(name = "verification_status", nullable = false, length = 30)
    private String verificationStatus = "UNVERIFIED";

    @Column(name = "confidence_score", precision = 5, scale = 4)
    private BigDecimal confidenceScore;

    @Column(name = "label_image_key", length = 500)
    private String labelImageKey;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "submitted_by_user")
    private UUID submittedByUser;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getProductId() { return productId; }
    public void setProductId(UUID productId) { this.productId = productId; }
    public BigDecimal getBasisQuantity() { return basisQuantity; }
    public void setBasisQuantity(BigDecimal basisQuantity) { this.basisQuantity = basisQuantity; }
    public String getBasisUnit() { return basisUnit; }
    public void setBasisUnit(String basisUnit) { this.basisUnit = basisUnit; }
    public BigDecimal getServingSize() { return servingSize; }
    public void setServingSize(BigDecimal servingSize) { this.servingSize = servingSize; }
    public String getServingUnit() { return servingUnit; }
    public void setServingUnit(String servingUnit) { this.servingUnit = servingUnit; }
    public BigDecimal getEnergyKcal() { return energyKcal; }
    public void setEnergyKcal(BigDecimal energyKcal) { this.energyKcal = energyKcal; }
    public BigDecimal getTotalSugarG() { return totalSugarG; }
    public void setTotalSugarG(BigDecimal totalSugarG) { this.totalSugarG = totalSugarG; }
    public BigDecimal getAddedSugarG() { return addedSugarG; }
    public void setAddedSugarG(BigDecimal addedSugarG) { this.addedSugarG = addedSugarG; }
    public BigDecimal getFreeSugarG() { return freeSugarG; }
    public void setFreeSugarG(BigDecimal freeSugarG) { this.freeSugarG = freeSugarG; }
    public BigDecimal getProteinG() { return proteinG; }
    public void setProteinG(BigDecimal proteinG) { this.proteinG = proteinG; }
    public BigDecimal getCarbohydratesG() { return carbohydratesG; }
    public void setCarbohydratesG(BigDecimal carbohydratesG) { this.carbohydratesG = carbohydratesG; }
    public BigDecimal getFatG() { return fatG; }
    public void setFatG(BigDecimal fatG) { this.fatG = fatG; }
    public BigDecimal getSaturatedFatG() { return saturatedFatG; }
    public void setSaturatedFatG(BigDecimal saturatedFatG) { this.saturatedFatG = saturatedFatG; }
    public BigDecimal getTransFatG() { return transFatG; }
    public void setTransFatG(BigDecimal transFatG) { this.transFatG = transFatG; }
    public BigDecimal getSodiumMg() { return sodiumMg; }
    public void setSodiumMg(BigDecimal sodiumMg) { this.sodiumMg = sodiumMg; }
    public BigDecimal getPrintedAddedSugarRdaPct() { return printedAddedSugarRdaPct; }
    public void setPrintedAddedSugarRdaPct(BigDecimal printedAddedSugarRdaPct) { this.printedAddedSugarRdaPct = printedAddedSugarRdaPct; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
    public BigDecimal getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(BigDecimal confidenceScore) { this.confidenceScore = confidenceScore; }
    public String getLabelImageKey() { return labelImageKey; }
    public void setLabelImageKey(String labelImageKey) { this.labelImageKey = labelImageKey; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public UUID getSubmittedByUser() { return submittedByUser; }
    public void setSubmittedByUser(UUID submittedByUser) { this.submittedByUser = submittedByUser; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
