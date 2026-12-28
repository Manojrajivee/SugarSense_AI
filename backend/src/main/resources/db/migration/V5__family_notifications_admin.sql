-- V5: Family Groups, Notifications, Administration, and Audit Events

CREATE TABLE family_groups (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    group_name      VARCHAR(150) NOT NULL,
    owner_user_id   UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE family_members (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_group_id     UUID NOT NULL REFERENCES family_groups(id) ON DELETE CASCADE,
    profile_id          UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    relationship_role   VARCHAR(30) NOT NULL,
    permission_level    VARCHAR(20) NOT NULL DEFAULT 'VIEW_ONLY',
    status              VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    joined_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_family_group_profile UNIQUE (family_group_id, profile_id),
    CONSTRAINT chk_family_permission
        CHECK (permission_level IN ('OWNER', 'MANAGE', 'VIEW_ONLY')),
    CONSTRAINT chk_family_status
        CHECK (status IN ('INVITED', 'ACTIVE', 'REVOKED'))
);

CREATE INDEX idx_family_members_profile_id ON family_members(profile_id);

CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id      UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    category        VARCHAR(40) NOT NULL,
    title           VARCHAR(200) NOT NULL,
    body            TEXT NOT NULL,
    read_at         TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_notifications_category
        CHECK (category IN ('DAILY_SUMMARY', 'GOAL_ALERT', 'SCAN_VERIFIED', 'FAMILY', 'SYSTEM'))
);

CREATE INDEX idx_notifications_profile_created ON notifications(profile_id, created_at DESC);

CREATE TABLE admin_users (
    user_id     UUID PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
    admin_role  VARCHAR(30) NOT NULL DEFAULT 'MODERATOR',
    is_active   BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_admin_role CHECK (admin_role IN ('SUPER_ADMIN', 'MODERATOR', 'NUTRITION_REVIEWER'))
);

CREATE TABLE audit_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_user_id   UUID REFERENCES app_users(id) ON DELETE SET NULL,
    action          VARCHAR(80) NOT NULL,
    entity_type     VARCHAR(60) NOT NULL,
    entity_id       UUID,
    old_value       JSONB,
    new_value       JSONB,
    reason          VARCHAR(300),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_events_entity ON audit_events(entity_type, entity_id, created_at DESC);
