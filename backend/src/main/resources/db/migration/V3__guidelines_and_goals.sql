-- V3: Versioned Nutrition Guidelines, Rules, and Daily Goals

CREATE TABLE nutrition_guidelines (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_body     VARCHAR(80) NOT NULL,
    code            VARCHAR(80) NOT NULL,
    version         VARCHAR(30) NOT NULL,
    title           VARCHAR(255) NOT NULL,
    source_url      VARCHAR(500),
    effective_from  DATE NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_guidelines_code_version UNIQUE (code, version)
);

CREATE TABLE guideline_rules (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    guideline_id        UUID NOT NULL REFERENCES nutrition_guidelines(id) ON DELETE CASCADE,
    age_category        VARCHAR(40) NOT NULL,
    sugar_type          VARCHAR(30) NOT NULL,
    recommendation_type VARCHAR(30) NOT NULL,
    percent_of_energy   NUMERIC(5,2),
    fixed_max_g         NUMERIC(10,3),
    requires_energy_ref BOOLEAN NOT NULL DEFAULT TRUE,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_gr_sugar_type
        CHECK (sugar_type IN ('TOTAL_SUGAR', 'ADDED_SUGAR', 'FREE_SUGAR')),
    CONSTRAINT chk_gr_percent_range
        CHECK (percent_of_energy IS NULL OR (percent_of_energy >= 0 AND percent_of_energy <= 100)),
    CONSTRAINT chk_gr_fixed_non_negative
        CHECK (fixed_max_g IS NULL OR fixed_max_g >= 0)
);

CREATE INDEX idx_guideline_rules_lookup
    ON guideline_rules(guideline_id, age_category, sugar_type);

CREATE TABLE daily_goals (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    guideline_rule_id   UUID REFERENCES guideline_rules(id) ON DELETE SET NULL,
    goal_type           VARCHAR(40) NOT NULL,
    target_value        NUMERIC(10,3) NOT NULL,
    unit                VARCHAR(15) NOT NULL DEFAULT 'g',
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_daily_goals_target_positive CHECK (target_value >= 0),
    CONSTRAINT chk_daily_goals_type
        CHECK (goal_type IN ('TOTAL_SUGAR', 'ADDED_SUGAR', 'FREE_SUGAR', 'CALORIES', 'PROTEIN', 'CARBS', 'FAT'))
);

CREATE INDEX idx_daily_goals_profile_active ON daily_goals(profile_id, is_active);
