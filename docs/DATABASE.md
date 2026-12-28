# Database Architecture — SugarSense AI

Primary database: **PostgreSQL 16** (`sugarsense`) with **Flyway** migrations in `backend/src/main/resources/db/migration/`.

## Migration Map
| Migration | Tables |
| :--- | :--- |
| `V1__auth_and_profiles.sql` | `app_users`, `auth_identities`, `auth_sessions`, `otp_verifications`, `user_profiles`, `user_preferences`, `legal_documents`, `consent_records` |
| `V2__food_and_scanning.sql` | `food_products`, `nutrition_facts`, `food_alternatives`, `food_scans` |
| `V3__guidelines_and_goals.sql` | `nutrition_guidelines`, `guideline_rules`, `daily_goals` |
| `V4__tracking_and_gym.sql` | `food_logs`, `daily_summaries`, `gym_profiles`, `macro_tracking` |
| `V5__family_notifications_admin.sql` | `family_groups`, `family_members`, `notifications`, `admin_users`, `audit_events` |
| `V6__seed_guidelines_and_legal.sql` | Initial versioned WHO/FSSAI guidelines & legal document records |

## Integrity & Design Rules
- `UUID` primary keys on all tables.
- `TIMESTAMPTZ` for all event timestamps.
- Partial unique indexes on nullable `app_users.email`, `app_users.phone_number`, and `food_products.barcode`.
- Separate nullable sugar columns (`total_sugar_g`, `added_sugar_g`, `free_sugar_g`); `NULL` means unknown.
- `CHECK` constraints enforce non-negative nutrition values, positive serving/basis quantities, and `added/free <= total` when both are non-null.
- `food_logs` snapshots nutrition values and references `nutrition_fact_id` plus `client_log_id` (`UUID UNIQUE`) for idempotent offline sync.
- `user_profiles.timezone` (default `Asia/Kolkata`) + `daily_summaries.(profile_id, local_date)` unique constraint ensure correct midnight rollover when traveling.
- `user_preferences` owns UI/accessibility settings (`preferred_language`, `easy_mode`, `voice_enabled`, `theme`) so they are not duplicated in `user_profiles`.
