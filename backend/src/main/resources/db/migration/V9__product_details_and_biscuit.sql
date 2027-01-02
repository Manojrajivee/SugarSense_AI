-- V9: Extended product import details, provenance, and biscuit portion metadata
-- Strictly backward-compatible nullable column additions on V2 tables.

ALTER TABLE food_products
    ADD COLUMN IF NOT EXISTS image_url        VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS ingredients_text TEXT,
    ADD COLUMN IF NOT EXISTS net_weight_g     NUMERIC(10,3),
    ADD COLUMN IF NOT EXISTS net_weight_unit  VARCHAR(10),
    ADD COLUMN IF NOT EXISTS piece_weight_g   NUMERIC(10,3),
    ADD COLUMN IF NOT EXISTS piece_count      INT,
    ADD COLUMN IF NOT EXISTS source_url       VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS retrieved_at     TIMESTAMPTZ;

ALTER TABLE nutrition_facts
    ADD COLUMN IF NOT EXISTS saturated_fat_g  NUMERIC(10,3),
    ADD COLUMN IF NOT EXISTS sodium_mg        NUMERIC(10,3);
