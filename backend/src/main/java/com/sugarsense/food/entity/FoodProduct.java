package com.sugarsense.food.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "food_products")
public class FoodProduct {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "barcode", length = 100)
    private String barcode;

    @Column(name = "product_name", nullable = false, length = 255)
    private String productName;

    @Column(name = "brand", length = 150)
    private String brand;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "country_code", length = 5)
    private String countryCode;

    @Column(name = "data_source", nullable = false, length = 100)
    private String dataSource;

    @Column(name = "verification_status", nullable = false, length = 30)
    private String verificationStatus = "UNVERIFIED";

    @Column(name = "image_url", length = 1000)
    private String imageUrl;

    @Column(name = "ingredients_text", columnDefinition = "TEXT")
    private String ingredientsText;

    @Column(name = "net_weight_g", precision = 10, scale = 3)
    private java.math.BigDecimal netWeightG;

    @Column(name = "net_weight_unit", length = 10)
    private String netWeightUnit;

    @Column(name = "piece_weight_g", precision = 10, scale = 3)
    private java.math.BigDecimal pieceWeightG;

    @Column(name = "piece_count")
    private Integer pieceCount;

    @Column(name = "servings_per_package", precision = 10, scale = 3)
    private java.math.BigDecimal servingsPerPackage;

    @Column(name = "servings_approximate")
    private Boolean servingsApproximate = Boolean.FALSE;

    @Column(name = "source_url", length = 1000)
    private String sourceUrl;

    @Column(name = "retrieved_at")
    private Instant retrievedAt;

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
    public String getBarcode() { return barcode; }
    public void setBarcode(String barcode) { this.barcode = barcode; }
    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }
    public String getBrand() { return brand; }
    public void setBrand(String brand) { this.brand = brand; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public String getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(String verificationStatus) { this.verificationStatus = verificationStatus; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getIngredientsText() { return ingredientsText; }
    public void setIngredientsText(String ingredientsText) { this.ingredientsText = ingredientsText; }
    public java.math.BigDecimal getNetWeightG() { return netWeightG; }
    public void setNetWeightG(java.math.BigDecimal netWeightG) { this.netWeightG = netWeightG; }
    public String getNetWeightUnit() { return netWeightUnit; }
    public void setNetWeightUnit(String netWeightUnit) { this.netWeightUnit = netWeightUnit; }
    public java.math.BigDecimal getPieceWeightG() { return pieceWeightG; }
    public void setPieceWeightG(java.math.BigDecimal pieceWeightG) { this.pieceWeightG = pieceWeightG; }
    public Integer getPieceCount() { return pieceCount; }
    public void setPieceCount(Integer pieceCount) { this.pieceCount = pieceCount; }
    public java.math.BigDecimal getServingsPerPackage() { return servingsPerPackage; }
    public void setServingsPerPackage(java.math.BigDecimal servingsPerPackage) { this.servingsPerPackage = servingsPerPackage; }
    public Boolean getServingsApproximate() { return servingsApproximate; }
    public void setServingsApproximate(Boolean servingsApproximate) { this.servingsApproximate = servingsApproximate; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public Instant getRetrievedAt() { return retrievedAt; }
    public void setRetrievedAt(Instant retrievedAt) { this.retrievedAt = retrievedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
