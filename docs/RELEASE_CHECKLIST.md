# SugarSense AI — Release Gate & Security Checklist (Week 11)

## 10 Critical Release-Gate Scenarios

| # | Scenario | Automated Verification | Status |
| :--- | :--- | :--- | :--- |
| 1 | Users do not need to log in every day (persistent refresh rotation) | `AuthServiceTest.refreshRotatesTokenAndRevokesPreviousSession` + live Vite proxy cookie test | Verified |
| 2 | Guest data never becomes another user's data | `AuthServiceTest.guestSessionsAreIsolatedWithDistinctUuids` | Verified |
| 3 | Scanning food never auto-logs consumed sugar | `FoodServiceTest.missingAddedSugarRemainsNullAndFlagsConfirmation`, `ScanServiceTest` | Verified |
| 4 | Missing added sugar never displays as `0` | `SugarCalculationEngineTest`, `NutritionLabelParserTest`, `AiExplanationServiceTest` | Verified |
| 5 | Multi-serving products scale accurately (`BigDecimal`) | `SugarCalculationEngineTest.scalesMultiServingProductAccuratelyWithBigDecimal` | Verified |
| 6 | Child profiles use validated age-appropriate guidelines | `GuidelineEngineTest.childProfileRequiresExplicitEnergyBasisInsteadOfAdult2000Kcal`, `AgeCategoryServiceTest` | Verified |
| 7 | Changing language (`en` ↔ `ta`) never deletes existing data | `ProfileServiceTest.changingLanguagePreservesOtherPreferences` | Verified |
| 8 | Family members cannot access unauthorized profiles | `FamilyServiceTest` (outsider + `VIEW_ONLY` blocked with `403`) | Verified |
| 9 | Midnight rollover & timezone changes handled accurately | `DailyTrackingServiceTest.groupsLateNightUtcTimestampIntoCorrectIndiaLocalDate` | Verified |
| 10 | Failed external food API never crashes the app | `FoodServiceTest.externalApiFailureReturnsGracefulFallback` | Verified |

## Security Hardening Applied
- `AuthRateLimitFilter`: per-IP sliding window limit (30 req/min) on login, register, OTP, and guest endpoints (`429 RATE_LIMITED`).
- HTTP headers on backend (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`) and frontend `nginx.conf`.
- Proper `400 INVALID_JSON` and `415 UNSUPPORTED_MEDIA_TYPE` error responses in `GlobalExceptionHandler`.
- Production secret hygiene verified: zero backend keys in `frontend-web/src/` or `frontend-web/dist/`.
- `JWT_SECRET` enforced `>= 32 bytes` at startup; `AUTH_COOKIE_SECURE=true` required in production HTTPS.

## Before Public Launch (Week 12)
- [ ] Replace local `JWT_SECRET` and `POSTGRES_PASSWORD` with strong managed secrets.
- [ ] Set `AUTH_COOKIE_SECURE=true` and `SPRING_PROFILES_ACTIVE=prod`.
- [ ] Restrict `CORS_ALLOWED_ORIGINS` strictly to production web/app domains.
- [ ] Configure real SMS OTP provider (`OtpSender`) and Google OAuth verifier credentials.
- [ ] Enable automated daily PostgreSQL backups and error monitoring (Sentry).
- [ ] Review FSSAI/NIN guideline edition (`FSSAI_FREE_SUGAR_REF`) with a qualified nutrition professional.
