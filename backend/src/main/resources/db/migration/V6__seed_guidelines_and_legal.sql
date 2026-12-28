-- V6: Seed Versioned Guideline References & Initial Legal Document Metadata
-- Note: Percentage-of-energy rules store fixed_max_g = NULL so the Guideline Engine
-- calculates gram thresholds deterministically from the user profile's energy basis.

INSERT INTO nutrition_guidelines (id, source_body, code, version, title, source_url, effective_from, is_active)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'WHO', 'WHO_FREE_SUGARS', '2015',
     'Guideline: Sugars intake for adults and children',
     'https://www.who.int/publications/i/item/9789241549028',
     DATE '2015-03-04', TRUE),
    ('11111111-1111-1111-1111-111111111102', 'FSSAI', 'FSSAI_FREE_SUGAR_REF', '2020-REVIEW',
     'Indian dietary sugar guidance reference (verify current FSSAI/NIN edition before clinical launch)',
     'https://www.fssai.gov.in/',
     DATE '2020-01-01', TRUE)
ON CONFLICT (code, version) DO NOTHING;

INSERT INTO guideline_rules (guideline_id, age_category, sugar_type, recommendation_type, percent_of_energy, fixed_max_g, requires_energy_ref, notes)
VALUES
    ('11111111-1111-1111-1111-111111111101', 'ADULT', 'FREE_SUGAR', 'STRONG', 10.00, NULL, TRUE,
     'WHO strong recommendation: reduce free sugars to less than 10% of total energy intake.'),
    ('11111111-1111-1111-1111-111111111101', 'ADULT', 'FREE_SUGAR', 'CONDITIONAL', 5.00, NULL, TRUE,
     'WHO conditional recommendation: further reduction below 5% of total energy intake.'),
    ('11111111-1111-1111-1111-111111111101', 'CHILD', 'FREE_SUGAR', 'STRONG', 10.00, NULL, TRUE,
     'WHO strong recommendation for children: less than 10% of total energy intake (requires validated pediatric energy basis).'),
    ('11111111-1111-1111-1111-111111111102', 'ADULT', 'ADDED_SUGAR', 'REFERENCE', 10.00, NULL, TRUE,
     'Reference placeholder for FSSAI/ICMR-NIN aligned added/free sugar guidance; review exact wording during Week 7 validation.');

INSERT INTO legal_documents (document_type, version, language, title, is_active, effective_from)
VALUES
    ('TERMS', '1.0', 'en', 'SugarSense AI Terms of Service', TRUE, DATE '2026-12-28'),
    ('PRIVACY', '1.0', 'en', 'SugarSense AI Privacy Policy', TRUE, DATE '2026-12-28'),
    ('MEDICAL_DISCLAIMER', '1.0', 'en', 'SugarSense AI Medical & Nutrition Disclaimer', TRUE, DATE '2026-12-28'),
    ('DATA_UPLOAD_CONSENT', '1.0', 'en', 'Label Image Upload Consent', TRUE, DATE '2026-12-28')
ON CONFLICT (document_type, version, language) DO NOTHING;
