-- V2: Food Products, Versioned Nutrition Facts, Alternatives, and Scans

CREATE TABLE food_products (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    barcode             VARCHAR(100),
    product_name        VARCHAR(255) NOT NULL,
    brand               VARCHAR(150),
    category            VARCHAR(100),
    country_code        VARCHAR(5),
    data_source         VARCHAR(100) NOT NULL,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'UNVERIFIED',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_food_products_verification
        CHECK (verification_status IN ('MANUFACTURER_VERIFIED', 'TRUSTED_DB', 'OCR_EXTRACTED', 'USER_CORRECTED', 'UNVERIFIED'))
);

CREATE UNIQUE INDEX uq_food_products_barcode_not_null
    ON food_products (barcode)
    WHERE barcode IS NOT NULL;

CREATE INDEX idx_food_products_name ON food_products (LOWER(product_name));

CREATE TABLE nutrition_facts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id          UUID NOT NULL REFERENCES food_products(id) ON DELETE CASCADE,
    basis_quantity      NUMERIC(10,3) NOT NULL DEFAULT 100.000,
    basis_unit          VARCHAR(10) NOT NULL DEFAULT 'g',
    serving_size        NUMERIC(10,3),
    serving_unit        VARCHAR(10),
    energy_kcal         NUMERIC(10,3),
    total_sugar_g       NUMERIC(10,3),
    added_sugar_g       NUMERIC(10,3),
    free_sugar_g        NUMERIC(10,3),
    protein_g           NUMERIC(10,3),
    carbohydrates_g     NUMERIC(10,3),
    fat_g               NUMERIC(10,3),
    data_source         VARCHAR(100) NOT NULL,
    verification_status VARCHAR(30) NOT NULL DEFAULT 'UNVERIFIED',
    confidence_score    NUMERIC(5,4),
    label_image_key     VARCHAR(500),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    submitted_by_user   UUID REFERENCES app_users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_nf_basis_positive CHECK (basis_quantity > 0),
    CONSTRAINT chk_nf_serving_positive CHECK (serving_size IS NULL OR serving_size > 0),
    CONSTRAINT chk_nf_non_negative CHECK (
        (energy_kcal IS NULL OR energy_kcal >= 0) AND
        (total_sugar_g IS NULL OR total_sugar_g >= 0) AND
        (added_sugar_g IS NULL OR added_sugar_g >= 0) AND
        (free_sugar_g IS NULL OR free_sugar_g >= 0) AND
        (protein_g IS NULL OR protein_g >= 0) AND
        (carbohydrates_g IS NULL OR carbohydrates_g >= 0) AND
        (fat_g IS NULL OR fat_g >= 0)
    ),
    CONSTRAINT chk_nf_added_le_total
        CHECK (added_sugar_g IS NULL OR total_sugar_g IS NULL OR added_sugar_g <= total_sugar_g),
    CONSTRAINT chk_nf_free_le_total
        CHECK (free_sugar_g IS NULL OR total_sugar_g IS NULL OR free_sugar_g <= total_sugar_g),
    CONSTRAINT chk_nf_confidence
        CHECK (confidence_score IS NULL OR (confidence_score >= 0 AND confidence_score <= 1)),
    CONSTRAINT chk_nf_verification
        CHECK (verification_status IN ('MANUFACTURER_VERIFIED', 'TRUSTED_DB', 'OCR_EXTRACTED', 'USER_CORRECTED', 'UNVERIFIED'))
);

CREATE INDEX idx_nutrition_facts_product_active
    ON nutrition_facts(product_id, is_active);

CREATE TABLE food_alternatives (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_product_id       UUID NOT NULL REFERENCES food_products(id) ON DELETE CASCADE,
    alternative_product_id  UUID NOT NULL REFERENCES food_products(id) ON DELETE CASCADE,
    reason_code             VARCHAR(60) NOT NULL,
    notes                   VARCHAR(300),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_alt_not_same CHECK (source_product_id <> alternative_product_id),
    CONSTRAINT uq_food_alternatives_pair UNIQUE (source_product_id, alternative_product_id)
);

CREATE TABLE food_scans (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    product_id          UUID REFERENCES food_products(id) ON DELETE SET NULL,
    scan_method         VARCHAR(20) NOT NULL,
    raw_barcode         VARCHAR(100),
    raw_ocr_text        TEXT,
    image_object_key    VARCHAR(500),
    resolution_status   VARCHAR(40) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_scan_method CHECK (scan_method IN ('BARCODE', 'CAMERA_OCR')),
    CONSTRAINT chk_scan_status
        CHECK (resolution_status IN ('VERIFIED', 'NEEDS_USER_CONFIRMATION', 'NOT_FOUND', 'EXTERNAL_ERROR'))
);

CREATE INDEX idx_food_scans_profile_created ON food_scans(profile_id, created_at DESC);
