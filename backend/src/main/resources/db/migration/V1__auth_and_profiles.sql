-- V1: Authentication, User Profiles, Preferences, and Legal Consent
-- PostgreSQL 13+ provides gen_random_uuid() natively (no superuser pgcrypto extension required).

CREATE TABLE app_users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255),
    phone_number    VARCHAR(20),
    password_hash   VARCHAR(255),
    account_status  VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_app_users_status
        CHECK (account_status IN ('ACTIVE', 'GUEST', 'SUSPENDED', 'DELETED'))
);

CREATE UNIQUE INDEX uq_app_users_email_not_null
    ON app_users (LOWER(email))
    WHERE email IS NOT NULL;

CREATE UNIQUE INDEX uq_app_users_phone_not_null
    ON app_users (phone_number)
    WHERE phone_number IS NOT NULL;

CREATE TABLE auth_identities (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    provider            VARCHAR(30) NOT NULL,
    provider_subject    VARCHAR(255) NOT NULL,
    is_verified         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_auth_identities_provider
        CHECK (provider IN ('EMAIL', 'PHONE_OTP', 'GOOGLE', 'GUEST')),
    CONSTRAINT uq_auth_identities_provider_subject
        UNIQUE (provider, provider_subject)
);

CREATE TABLE auth_sessions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    refresh_token_hash  VARCHAR(255) NOT NULL UNIQUE,
    client_platform     VARCHAR(20) NOT NULL,
    device_name         VARCHAR(150),
    expires_at          TIMESTAMPTZ NOT NULL,
    revoked_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_auth_sessions_platform
        CHECK (client_platform IN ('WEB', 'ANDROID', 'IOS'))
);

CREATE INDEX idx_auth_sessions_user_id ON auth_sessions(user_id);

CREATE TABLE otp_verifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID REFERENCES app_users(id) ON DELETE SET NULL,
    destination     VARCHAR(255) NOT NULL,
    channel         VARCHAR(20) NOT NULL,
    code_hash       VARCHAR(255) NOT NULL,
    attempts        INT NOT NULL DEFAULT 0,
    max_attempts    INT NOT NULL DEFAULT 5,
    expires_at      TIMESTAMPTZ NOT NULL,
    verified_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_otp_channel CHECK (channel IN ('SMS', 'EMAIL')),
    CONSTRAINT chk_otp_attempts CHECK (attempts >= 0 AND max_attempts > 0)
);

CREATE INDEX idx_otp_destination_created ON otp_verifications(destination, created_at DESC);

CREATE TABLE user_profiles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    full_name       VARCHAR(150) NOT NULL,
    date_of_birth   DATE,
    sex             VARCHAR(20),
    height_cm       NUMERIC(6,2),
    weight_kg       NUMERIC(6,2),
    activity_level  VARCHAR(30),
    timezone        VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    is_primary      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_user_profiles_height CHECK (height_cm IS NULL OR height_cm > 0),
    CONSTRAINT chk_user_profiles_weight CHECK (weight_kg IS NULL OR weight_kg > 0),
    CONSTRAINT chk_user_profiles_activity
        CHECK (activity_level IS NULL OR activity_level IN ('SEDENTARY', 'LIGHT', 'MODERATE', 'ACTIVE', 'VERY_ACTIVE'))
);

CREATE INDEX idx_user_profiles_user_id ON user_profiles(user_id);

CREATE TABLE user_preferences (
    profile_id          UUID PRIMARY KEY REFERENCES user_profiles(id) ON DELETE CASCADE,
    preferred_language  VARCHAR(10) NOT NULL DEFAULT 'en',
    easy_mode           BOOLEAN NOT NULL DEFAULT FALSE,
    voice_enabled       BOOLEAN NOT NULL DEFAULT FALSE,
    theme               VARCHAR(20) NOT NULL DEFAULT 'SYSTEM',
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_user_preferences_lang CHECK (preferred_language IN ('en', 'ta')),
    CONSTRAINT chk_user_preferences_theme CHECK (theme IN ('LIGHT', 'DARK', 'SYSTEM'))
);

CREATE TABLE legal_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_type   VARCHAR(40) NOT NULL,
    version         VARCHAR(30) NOT NULL,
    language        VARCHAR(10) NOT NULL DEFAULT 'en',
    title           VARCHAR(200) NOT NULL,
    content_url     VARCHAR(500),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    effective_from  DATE NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_legal_doc_type
        CHECK (document_type IN ('TERMS', 'PRIVACY', 'MEDICAL_DISCLAIMER', 'DATA_UPLOAD_CONSENT')),
    CONSTRAINT uq_legal_doc_type_version_lang
        UNIQUE (document_type, version, language)
);

CREATE TABLE consent_records (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    legal_document_id   UUID NOT NULL REFERENCES legal_documents(id) ON DELETE RESTRICT,
    accepted_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at          TIMESTAMPTZ,
    source_platform     VARCHAR(20) NOT NULL,
    CONSTRAINT chk_consent_platform
        CHECK (source_platform IN ('WEB', 'ANDROID', 'IOS'))
);

CREATE INDEX idx_consent_records_profile_id ON consent_records(profile_id);
