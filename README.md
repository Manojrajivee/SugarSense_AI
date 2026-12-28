# SugarSense AI

Production-oriented nutrition & sugar awareness platform with a **Spring Boot modular monolith** backend, **React + Vite** web app, **React Native (Expo)** Android app, and **PostgreSQL** with Flyway migrations.

## Architecture Principles
- Clients (`frontend-web/`, `mobile-app/`) never connect directly to PostgreSQL.
- All business logic and nutrition math run deterministically on the backend using `BigDecimal`.
- Missing sugar values remain `NULL` / **Unknown** — never defaulted to `0`.
- AI explanations read strictly from verified backend calculations and cannot invent nutrition values.
- Nutrition guidelines (WHO / FSSAI) are versioned in PostgreSQL with source metadata.

## Repository Layout
```text
sugarsense-ai/
├── frontend-web/      # React + Vite + TypeScript + Tailwind CSS (Dockerfile, nginx.conf)
├── mobile-app/        # React Native + Expo + TypeScript + Expo Router (app.json, src/)
├── backend/           # Java 17 + Spring Boot 3.4 Modular Monolith (Dockerfile, pom.xml)
├── database/          # migrations/ notes, seeds/, documentation/, backups/
├── infrastructure/    # docker/, deployment/, monitoring/
├── docs/              # SRS, Architecture, Database, API, Security, Deployment, Testing
├── .github/workflows/ # frontend-ci.yml, backend-ci.yml, deploy.yml
├── docker-compose.yml # postgres (default), full stack (--profile full), storage, cache
├── .env.example
├── .gitignore
├── README.md
└── LICENSE
```

## Quick Start (Week 1)

### 1. Start PostgreSQL (or Full Stack)
```bash
cp .env.example .env
docker compose up -d postgres

# Optional: build and run backend + web + postgres in containers
docker compose --profile full up --build -d
```

### 2. Run Backend (`backend/`)
```bash
cd backend
mvn spring-boot:run
```
(Optional: run `mvn wrapper:wrapper` once inside `backend/` if you want `./mvnw` committed to the repo.)
- Health check: `http://localhost:8080/actuator/health`
- API info: `http://localhost:8080/api/v1/system/health`
- OpenAPI / Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Run Frontend Web (`frontend-web/`)
```bash
cd frontend-web
npm install
npm run dev
```
- Web app: `http://localhost:5173`

## Branching Strategy
- `main`: production-ready releases only (protected)
- `develop`: staging & integration
- `feature/*`: e.g. `feature/landing-page`, `feature/authentication`, `feature/food-scanner`
