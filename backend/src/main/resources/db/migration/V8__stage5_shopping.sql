-- V8: Stage 5 Smart Shopping Mode (Backward-compatible addition only)

CREATE TABLE shopping_list_items (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id  UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
    product_id  UUID REFERENCES food_products(id) ON DELETE SET NULL,
    item_name   VARCHAR(255) NOT NULL,
    notes       VARCHAR(300),
    checked     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_shopping_list_profile_created
    ON shopping_list_items(profile_id, created_at DESC);
