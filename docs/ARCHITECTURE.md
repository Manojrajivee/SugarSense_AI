# System Architecture — SugarSense AI

## 1. Five-Layer Architecture
1. **Frontend Layer**: `frontend-web/` (React + Vite + TypeScript + Tailwind, including `/admin` routes) and `mobile-app/` (React Native + Expo + Expo Router).
2. **Backend Layer**: `backend/` (Java 17 + Spring Boot 3.4 modular monolith using Maven).
3. **Core Intelligence Layer**:
   - Food Recognition & Normalization Engine (`scanner/`, `food/`)
   - Sugar Calculation Engine (`nutrition/`)
   - Nutrition Guideline Engine (`guidelines/`)
   - Gym Nutrition Engine (`gym/` — independent module tracking calories, protein, carbs, fat, total/added/free sugar)
   - Daily Tracking Engine (`tracking/`, `goals/`, `reports/`)
   - AI Explanation Service (`integration/ai/` — read-only layer grounded in verified JSON facts)
4. **Data Layer**: PostgreSQL 16 (Flyway versioned migrations), S3-compatible Object Storage for label images, optional Redis cache.
5. **Deployment Infrastructure**: Vercel/Cloudflare Pages (Web), Render/Fly/container host (Backend), Managed PostgreSQL, Expo EAS (Android), GitHub Actions CI.

## 2. Backend Module Layout (`com.sugarsense.*`)
- `config/`, `common/`
- `auth/`, `user/`, `family/`
- `food/`, `scanner/`, `nutrition/`, `guidelines/`
- `tracking/`, `goals/`, `gym/`
- `notifications/`, `reports/`, `admin/`
- `integration/` (`openfoodfacts/`, `ocr/`, `google/`, `ai/`)

Each module follows: `controller/` → `service/` → `repository/` → `entity/` + `dto/` + `mapper/`.

## 3. Data Priority Cascade
1. `MANUFACTURER_VERIFIED`
2. `TRUSTED_DB` (e.g., Open Food Facts vetted values)
3. `OCR_EXTRACTED`
4. `USER_CORRECTED`
5. `UNKNOWN` (`NULL` in DB — never defaulted to `0`)
