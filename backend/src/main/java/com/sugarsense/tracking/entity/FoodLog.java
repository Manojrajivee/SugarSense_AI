package com.sugarsense.tracking.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "food_logs")
public class FoodLog {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "client_log_id", unique = true)
    private UUID clientLogId;

    @Column(name = "profile_id", nullable = false)
    private UUID profileId;

    @Column(name = "product_id")
    private UUID productId;

    @Column(name = "nutrition_fact_id")
    private UUID nutritionFactId;

    @Column(name = "consumed_quantity", nullable = false, precision = 10, scale = 3)
    private BigDecimal consumedQuantity;

    @Column(name = "quantity_unit", nullable = false, length = 10)
    private String quantityUnit;

    @Column(name = "consumed_at", nullable = false)
    private Instant consumedAt;

    @Column(name = "local_date", nullable = false)
    private LocalDate localDate;

    @Column(name = "timezone", nullable = false, length = 64)
    private String timezone;

    @Column(name = "meal_type", length = 20)
    private String mealType;

    // Immutable snapshot values at time of logging
    @Column(name = "energy_kcal", precision = 10, scale = 3)
    private BigDecimal energyKcal;

    @Column(name = "protein_g", precision = 10, scale = 3)
    private BigDecimal proteinG;

    @Column(name = "carbohydrates_g", precision = 10, scale = 3)
    private BigDecimal carbohydratesG;

    @Column(name = "fat_g", precision = 10, scale = 3)
    private BigDecimal fatG;

    @Column(name = "total_sugar_g", precision = 10, scale = 3)
    private BigDecimal totalSugarG;

    @Column(name = "added_sugar_g", precision = 10, scale = 3)
    private BigDecimal addedSugarG;

    @Column(name = "free_sugar_g", precision = 10, scale = 3)
    private BigDecimal freeSugarG;

    @Column(name = "has_unknown_sugar", nullable = false)
    private boolean hasUnknownSugar;

    @Column(name = "data_source", length = 100)
    private String dataSource;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getClientLogId() { return clientLogId; }
    public void setClientLogId(UUID clientLogId) { this.clientLogId = clientLogId; }
    public UUID getProfileId() { return profileId; }
    public void setProfileId(UUID profileId) { this.profileId = profileId; }
    public UUID getProductId() { return productId; }
    public void setProductId(UUID productId) { this.productId = productId; }
    public UUID getNutritionFactId() { return nutritionFactId; }
    public void setNutritionFactId(UUID nutritionFactId) { this.nutritionFactId = nutritionFactId; }
    public BigDecimal getConsumedQuantity() { return consumedQuantity; }
    public void setConsumedQuantity(BigDecimal consumedQuantity) { this.consumedQuantity = consumedQuantity; }
    public String getQuantityUnit() { return quantityUnit; }
    public void setQuantityUnit(String quantityUnit) { this.quantityUnit = quantityUnit; }
    public Instant getConsumedAt() { return consumedAt; }
    public void setConsumedAt(Instant consumedAt) { this.consumedAt = consumedAt; }
    public LocalDate getLocalDate() { return localDate; }
    public void setLocalDate(LocalDate localDate) { this.localDate = localDate; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public String getMealType() { return mealType; }
    public void setMealType(String mealType) { this.mealType = mealType; }
    public BigDecimal getEnergyKcal() { return energyKcal; }
    public void setEnergyKcal(BigDecimal energyKcal) { this.energyKcal = energyKcal; }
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
    public boolean isHasUnknownSugar() { return hasUnknownSugar; }
    public void setHasUnknownSugar(boolean hasUnknownSugar) { this.hasUnknownSugar = hasUnknownSugar; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Instant getCreatedAt() { return createdAt; }
}
