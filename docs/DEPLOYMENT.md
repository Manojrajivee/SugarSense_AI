# Deployment Architecture — SugarSense AI (Week 12 Complete)

| Component | Development | Production Target | Config File |
| :--- | :--- | :--- | :--- |
| Website (`frontend-web/`) | Vite dev server (`:5173`, `/api` proxy) | Vercel or Cloudflare Pages | `frontend-web/vercel.json`, `frontend-web/Dockerfile` |
| Android (`mobile-app/`) | Expo Go / dev client | Expo EAS Build → Google Play | `mobile-app/eas.json`, `mobile-app/app.json` |
| Backend (`backend/`) | Spring Boot local (`:8080`) | Docker container on Render | `render.yaml`, `backend/Dockerfile`, `application-prod.yml` |
| Database | Local PostgreSQL 16 (`sugarsense`) | Managed PostgreSQL 16 + daily backups | `database/setup_local_postgres.sql`, `database/backups/backup_postgres.ps1` |
| Image Storage | Optional Docker MinIO (`--profile storage`) | S3 / Cloudflare R2 | `docker-compose.yml` |
| CI/CD | GitHub Actions | Path-scoped CI + Docker release build | `.github/workflows/*.yml` |

## Production Launch Steps
1. **Database**: Provision managed PostgreSQL 16 with SSL and automated daily backups.
2. **Backend (Render)**: Connect repo using `render.yaml`; set `CORS_ALLOWED_ORIGINS` to your deployed web URL. `application-prod.yml` enforces `AUTH_COOKIE_SECURE=true` and disables Swagger UI.
3. **Frontend Web (Vercel)**: Set root directory to `frontend-web/`, set `VITE_API_BASE_URL` to `https://<your-api>/api/v1`, deploy.
4. **Android (EAS)**: Run `cd mobile-app && npm install && npx eas build --profile preview --platform android` for APK testing, then `--profile production` for Google Play AAB.
5. **Post-launch**: Verify `/actuator/health` returns `UP`, confirm refresh cookies work over HTTPS, and run through `docs/RELEASE_CHECKLIST.md`.
