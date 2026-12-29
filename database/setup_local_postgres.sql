-- SugarSense AI — Local PostgreSQL 16 Bootstrap Script
-- Run this ONCE as the 'postgres' superuser in pgAdmin Query Tool
-- or via psql:
--   & "C:\Program Files\PostgreSQL\16\bin\psql.exe" -U postgres -h localhost -f database/setup_local_postgres.sql

-- 1. Create dedicated application role (replace password with your own local password)
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sugarsense_app') THEN
        CREATE ROLE sugarsense_app WITH LOGIN PASSWORD 'change_me_local_dev';
    END IF;
END
$$;

-- 2. Create database owned by sugarsense_app (run outside transaction block if executing manually)
-- If 'sugarsense' already exists, skip this statement.
SELECT 'CREATE DATABASE sugarsense OWNER sugarsense_app'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'sugarsense')\gexec

-- 3. Grant full schema rights to sugarsense_app on the sugarsense database
\connect sugarsense
GRANT ALL PRIVILEGES ON SCHEMA public TO sugarsense_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO sugarsense_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO sugarsense_app;
