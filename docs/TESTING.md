# Testing Strategy — SugarSense AI

## Test Layers
1. Frontend component & translation tests (`frontend-web/`)
2. Backend unit tests (`BigDecimal` sugar & macro math, guideline rules)
3. API integration tests (Spring MockMvc / Testcontainers)
4. Database & Flyway migration validation tests
5. OCR parsing tests (fixtures for Indian & international labels)
6. Security & family privacy isolation tests
7. Accessibility / Easy Mode checks
8. End-to-end user journey tests

## 10 Critical Release Gate Scenarios
1. Users do not need to log in every day (persistent refresh sessions).
2. Guest data never leaks into another user's account.
3. Scanning food never automatically increases consumed sugar.
4. Missing added sugar is never displayed as `0`.
5. Multi-serving products scale accurately.
6. Child profiles use appropriate validated guidelines.
7. Changing language (`en` ↔ `ta`) never deletes existing data.
8. Family members cannot access unauthorized profiles.
9. Dashboard handles midnight rollover and timezone changes accurately.
10. Failed external food API (Open Food Facts) degrades gracefully without crashing.
