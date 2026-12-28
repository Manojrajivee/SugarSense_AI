# Database Migrations (Single Source of Truth)

Executable Flyway migrations are packaged inside the backend container so `backend/` builds cleanly as a standalone image:

- Runtime location: `backend/src/main/resources/db/migration/` (`V1`–`V6` SQL files)

Do **not** copy divergent SQL files here. Export snapshots or migration review notes into this folder only when preparing DB documentation or DBA sign-off.
