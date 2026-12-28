# Deployment notes
- Production backend image: `backend/Dockerfile`
- Production frontend web image: `frontend-web/Dockerfile` (with `frontend-web/nginx.conf`)
- Configure environment variables from `.env.example` in your hosting provider (Render / Railway / Fly.io / Vercel / Cloudflare Pages).
- Always run against managed PostgreSQL with SSL and automated daily backups.
