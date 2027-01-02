-- V7: Stage 2 Daily-Use Features (Backward-compatible additions only)
-- Adds user_favourites and user_reminders without altering existing V1-V6 tables.

CREATE TABLE user_favourites (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id  UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    product_id  UUID NOT NULL REFERENCES food_products(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_user_favourites_profile_product UNIQUE (profile_id, product_id)
);

CREATE INDEX idx_user_favourites_profile_created
    ON user_favourites(profile_id, created_at DESC);

CREATE TABLE user_reminders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    reminder_type   VARCHAR(40) NOT NULL,
    enabled         BOOLEAN NOT NULL DEFAULT TRUE,
    reminder_time   VARCHAR(5) NOT NULL DEFAULT '20:00',
    timezone        VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_user_reminders_profile_type UNIQUE (profile_id, reminder_type),
    CONSTRAINT chk_user_reminders_type
        CHECK (reminder_type IN ('DAILY_LOGGING', 'CHECK_LABELS', 'DAILY_REVIEW', 'WEEKLY_REPORT', 'PERSONAL_GOAL')),
    CONSTRAINT chk_user_reminders_time
        CHECK (reminder_time ~ '^[0-2][0-9]:[0-5][0-9]$')
);

CREATE INDEX idx_user_reminders_profile ON user_reminders(profile_id);
