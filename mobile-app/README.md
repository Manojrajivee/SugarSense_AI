# SugarSense AI Mobile App (Expo / React Native)

Planned for **Week 10** of the roadmap. This shell reserves the exact module layout so API contracts stay mobile-compatible from Week 1 onward.

## Planned Directories
- `app/` — Expo Router routes
- `components/` — Reusable UI & Sugar Meter components
- `screens/` — Auth, Onboarding, Dashboard, Scanner, Goals, History, Profile
- `navigation/` — Tab & stack guards
- `services/` — Shared REST API client (Bearer JWT + refresh token) & offline queue
- `scanner/` — Camera barcode + on-device OCR extraction
- `hooks/` — Session, sync, and voice guidance hooks
