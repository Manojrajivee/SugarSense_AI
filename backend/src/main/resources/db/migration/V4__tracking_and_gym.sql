-- V4: Consumption Snapshots, Timezone-Aware Daily Summaries, and Gym Mode Macros

CREATE TABLE food_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_log_id       UUID UNIQUE,
    profile_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    product_id          UUID REFERENCES food_products(id) ON DELETE SET NULL,
    nutrition_fact_id   UUID REFERENCES nutrition_facts(id) ON DELETE SET NULL,
    consumed_quantity   NUMERIC(10,3) NOT NULL,
    quantity_unit       VARCHAR(10) NOT NULL,
    consumed_at         TIMESTAMPTZ NOT NULL,
    local_date          DATE NOT NULL,
    timezone            VARCHAR(64) NOT NULL,
    meal_type           VARCHAR(20),
    energy_kcal         NUMERIC(10,3),
    protein_g           NUMERIC(10,3),
    carbohydrates_g     NUMERIC(10,3),
    fat_g               NUMERIC(10,3),
    total_sugar_g       NUMERIC(10,3),
    added_sugar_g       NUMERIC(10,3),
    free_sugar_g        NUMERIC(10,3),
    has_unknown_sugar   BOOLEAN NOT NULL DEFAULT FALSE,
    data_source         VARCHAR(100),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_food_logs_qty_positive CHECK (consumed_quantity > 0),
    CONSTRAINT chk_food_logs_non_negative CHECK (
        (energy_kcal IS NULL OR energy_kcal >= 0) AND
        (protein_g IS NULL OR protein_g >= 0) AND
        (carbohydrates_g IS NULL OR carbohydrates_g >= 0) AND
        (fat_g IS NULL OR fat_g >= 0) AND
        (total_sugar_g IS NULL OR total_sugar_g >= 0) AND
        (added_sugar_g IS NULL OR added_sugar_g >= 0) AND
        (free_sugar_g IS NULL OR free_sugar_g >= 0)
    ),
    CONSTRAINT chk_food_logs_meal_type
        CHECK (meal_type IS NULL OR meal_type IN ('BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'PRE_WORKOUT', 'POST_WORKOUT'))
);

CREATE INDEX idx_food_logs_profile_date ON food_logs(profile_id, local_date DESC);

CREATE TABLE daily_summaries (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    local_date          DATE NOT NULL,
    timezone            VARCHAR(64) NOT NULL,
    guideline_rule_id   UUID REFERENCES guideline_rules(id) ON DELETE SET NULL,
    total_sugar_g       NUMERIC(10,3) NOT NULL DEFAULT 0,
    added_sugar_g       NUMERIC(10,3) NOT NULL DEFAULT 0,
    free_sugar_g        NUMERIC(10,3) NOT NULL DEFAULT 0,
    guideline_max_g     NUMERIC(10,3),
    unknown_sugar_items INT NOT NULL DEFAULT 0,
    logged_items_count  INT NOT NULL DEFAULT 0,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_daily_summaries_profile_date UNIQUE (profile_id, local_date),
    CONSTRAINT chk_daily_summaries_non_negative CHECK (
        total_sugar_g >= 0 AND
        added_sugar_g >= 0 AND
        free_sugar_g >= 0 AND
        unknown_sugar_items >= 0 AND
        logged_items_count >= 0
    )
);

CREATE TABLE gym_profiles (
    profile_id          UUID PRIMARY KEY REFERENCES user_profiles(id) ON DELETE CASCADE,
    fitness_goal        VARCHAR(30) NOT NULL DEFAULT 'MAINTENANCE',
    target_calories     NUMERIC(10,2),
    target_protein_g    NUMERIC(10,2),
    target_carbs_g      NUMERIC(10,2),
    target_fat_g        NUMERIC(10,2),
    target_sugar_g      NUMERIC(10,2),
    is_enabled          BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_gym_goal
        CHECK (fitness_goal IN ('FAT_LOSS', 'MAINTENANCE', 'MUSCLE_GAIN', 'ENDURANCE')),
    CONSTRAINT chk_gym_targets_non_negative CHECK (
        (target_calories IS NULL OR target_calories >= 0) AND
        (target_protein_g IS NULL OR target_protein_g >= 0) AND
        (target_carbs_g IS NULL OR target_carbs_g >= 0) AND
        (target_fat_g IS NULL OR target_fat_g >= 0) AND
        (target_sugar_g IS NULL OR target_sugar_g >= 0)
    )
);

CREATE TABLE macro_tracking (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    local_date          DATE NOT NULL,
    timezone            VARCHAR(64) NOT NULL,
    total_calories      NUMERIC(10,3) NOT NULL DEFAULT 0,
    protein_g           NUMERIC(10,3) NOT NULL DEFAULT 0,
    carbohydrates_g     NUMERIC(10,3) NOT NULL DEFAULT 0,
    fat_g               NUMERIC(10,3) NOT NULL DEFAULT 0,
    total_sugar_g       NUMERIC(10,3) NOT NULL DEFAULT 0,
    added_sugar_g       NUMERIC(10,3) NOT NULL DEFAULT 0,
    free_sugar_g        NUMERIC(10,3) NOT NULL DEFAULT 0,
    unknown_macro_items INT NOT NULL DEFAULT 0,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_macro_tracking_profile_date UNIQUE (profile_id, local_date),
    CONSTRAINT chk_macro_non_negative CHECK (
        total_calories >= 0 AND protein_g >= 0 AND carbohydrates_g >= 0 AND
        fat_g >= 0 AND total_sugar_g >= 0 AND added_sugar_g >= 0 AND free_sugar_g >= 0
    )
);
