package com.sugarsense.guidelines.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "nutrition_guidelines")
public class NutritionGuideline {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "source_body", nullable = false, length = 80)
    private String sourceBody;

    @Column(name = "code", nullable = false, length = 80)
    private String code;

    @Column(name = "version", nullable = false, length = 30)
    private String version;

    @Column(name = "title", nullable = false, length = 255)
    private String title;

    @Column(name = "source_url", length = 500)
    private String sourceUrl;

    @Column(name = "effective_from", nullable = false)
    private LocalDate effectiveFrom;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public UUID getId() { return id; }
    public String getSourceBody() { return sourceBody; }
    public String getCode() { return code; }
    public String getVersion() { return version; }
    public String getTitle() { return title; }
    public String getSourceUrl() { return sourceUrl; }
    public LocalDate getEffectiveFrom() { return effectiveFrom; }
    public boolean isActive() { return active; }
    public Instant getCreatedAt() { return createdAt; }
}
