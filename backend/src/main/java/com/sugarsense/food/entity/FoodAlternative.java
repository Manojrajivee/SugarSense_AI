package com.sugarsense.food.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "food_alternatives")
public class FoodAlternative {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "source_product_id", nullable = false)
    private UUID sourceProductId;

    @Column(name = "alternative_product_id", nullable = false)
    private UUID alternativeProductId;

    @Column(name = "reason_code", nullable = false, length = 60)
    private String reasonCode;

    @Column(name = "notes", length = 300)
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public UUID getId() { return id; }
    public UUID getSourceProductId() { return sourceProductId; }
    public UUID getAlternativeProductId() { return alternativeProductId; }
    public String getReasonCode() { return reasonCode; }
    public String getNotes() { return notes; }
    public Instant getCreatedAt() { return createdAt; }
}
