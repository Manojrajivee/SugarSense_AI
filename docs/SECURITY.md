# Security & Privacy Plan — SugarSense AI

- **Transport**: HTTPS enforced in staging and production; CORS restricted to explicit origins.
- **Auth**: Supports both `HttpOnly` refresh cookies (Web) and Bearer JWT + refresh tokens (Mobile) from Week 3.
- **Guest Isolation**: Guest sessions use `account_status = 'GUEST'` with isolated UUIDs and scheduled cleanup.
- **Authorization**: Every query is scoped to authenticated `user_id` / authorized `family_members` permission level. Admin endpoints require `ROLE_ADMIN` + `admin_users` membership.
- **Secrets**: API keys (OTP, Google OAuth, AI provider, DB, storage) live strictly in backend environment variables — never in `VITE_*` or `EXPO_PUBLIC_*`.
- **Consent & Audit**: `consent_records` links to versioned `legal_documents`; manual nutrition edits record old/new JSON snapshots in `audit_events`.
