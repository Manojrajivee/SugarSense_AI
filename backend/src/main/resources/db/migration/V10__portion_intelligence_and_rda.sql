-- V10: Know Your Portion metadata (servings per package, trans fat, printed %RDA, guideline review date)
-- Strictly backward-compatible nullable additions.

ALTER TABLE food_products
    ADD COLUMN IF NOT EXISTS servings_per_package NUMERIC(10,3),
    ADD COLUMN IF NOT EXISTS servings_approximate BOOLEAN DEFAULT FALSE;

ALTER TABLE nutrition_facts
    ADD COLUMN IF NOT EXISTS trans_fat_g NUMERIC(10,3),
    ADD COLUMN IF NOT EXISTS printed_added_sugar_rda_pct NUMERIC(6,2);

ALTER TABLE nutrition_guidelines
    ADD COLUMN IF NOT EXISTS last_reviewed_date DATE;

UPDATE nutrition_guidelines
SET last_reviewed_date = DATE '2026-12-30'
WHERE last_reviewed_date IS NULL;

-- Ensure FSSAI record clearly states it is a labelling/reference placeholder and NOT an invented daily limit.
UPDATE guideline_rules
SET notes = 'FSSAI labelling & Indian dietary reference link (verify current FSSAI/ICMR-NIN edition before citing a fixed gram limit). WHO free-sugar recommendations are tracked separately.'
WHERE guideline_id = '11111111-1111-1111-1111-111111111102';
