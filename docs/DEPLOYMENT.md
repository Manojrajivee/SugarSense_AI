# Deployment Architecture — SugarSense AI

| Component | Development | Production Target |
| :--- | :--- | :--- |
| Website (`frontend-web/`) | Vite dev server (`:5173`) | Vercel or Cloudflare Pages |
| Android (`mobile-app/`) | Expo Go / dev client | Expo EAS Build → Google Play |
| Backend (`backend/`) | Spring Boot local (`:8080`) | Docker container on Render / managed Java host |
| Database | Docker `postgres:16-alpine` | Managed PostgreSQL with daily automated backups |
| Image Storage | Optional Docker MinIO (`--profile storage`) | S3 / Cloudflare R2 (private bucket, signed URLs) |
| Cache (Optional) | Optional Docker Redis (`--profile cache`) | Managed Redis when scaling past 1 backend replica |
