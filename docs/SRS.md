# Software Requirements Specification (SRS) — SugarSense AI

## 1. Purpose
SugarSense AI helps individuals, families, elderly users (Easy Mode), and fitness-focused users track **Total Sugar**, **Added Sugar**, and **Free Sugar** against versioned **WHO** and **FSSAI** nutrition guidelines across **Web** and **Android**.

## 2. Core Non-Negotiable Rules
1. Clients never access PostgreSQL directly; all business logic flows through Spring Boot REST APIs.
2. Nutrition and sugar calculations are deterministic (`BigDecimal`) on the backend.
3. Missing nutrition values remain `NULL` / **Unknown** — never defaulted to `0`.
4. Scanning a food product never automatically logs consumption.
5. AI explanations cannot invent numeric nutrition values.
6. Every guideline threshold carries source body, version, and applicable energy/age basis.

## 3. Target User Flows
- Public discovery (Landing, Features, WHO/FSSAI Guidelines, Terms/Privacy/Disclaimer)
- Auth: Email, Phone OTP, Google OAuth, and isolated Guest Session
- Profile onboarding: DOB/age category, timezone, language (`en`/`ta`), Easy Mode, voice toggle
- Two Sugar Meters: Total Sugar vs. Added/Free Sugar
- Food scanning: Barcode lookup (Open Food Facts) + Camera OCR label extraction with user verification
- Daily tracking, goals, weekly reports, independent Gym Mode macro tracking
- Family groups with role-based privacy scoping
- Admin moderation queue & versioned guideline management

## 4. 12-Week Milestone Plan
- **Week 1**: Foundation, docs, Docker/Postgres, Flyway V1–V6, backend & frontend shells
- **Week 2**: Landing page, design system, EN/TA i18n, FAQ/legal, accessibility
- **Week 3**: Auth (Email, OTP, Google, Guest, persistent refresh)
- **Week 4**: Onboarding, profiles, timezone, dashboard, Two Sugar Meters
- **Week 5**: Food products, nutrition facts, Open Food Facts, barcode lookup
- **Week 6**: Camera scanner, OCR extraction, label parsing, verification UI
- **Week 7**: Sugar calculation engine & Guideline engine
- **Week 8**: Daily tracking, snapshots, summaries, goals, weekly reports
- **Week 9**: Gym Mode, family groups, alternatives, AI explanations
- **Week 10**: Android app (`mobile-app/`)
- **Week 11**: Security, accessibility, and critical scenario test suites
- **Week 12**: Production deployment, backups, monitoring, Android release build
