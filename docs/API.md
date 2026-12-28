# API Specification — SugarSense AI (`/api/v1`)

## Standard Response Envelope
```json
{
  "success": true,
  "data": {},
  "meta": {
    "timestamp": "2026-12-28T14:20:00Z"
  },
  "error": null
}
```

## API Groups
| Group | Base Path | Status |
| :--- | :--- | :--- |
| System Health | `/api/v1/system` | Implemented (Week 1) |
| Authentication | `/api/v1/auth` | Week 3 |
| User Profiles & Preferences | `/api/v1/profiles` | Week 4 |
| Food Catalog | `/api/v1/foods` | Week 5 |
| Scanner (Barcode & OCR) | `/api/v1/scans` | Week 5–6 |
| Nutrition Calculations | `/api/v1/nutrition` | Week 7 |
| Guidelines | `/api/v1/guidelines` | Week 7 (seeded in Week 1) |
| Food Logs & Summaries | `/api/v1/food-logs` | Week 8 |
| Goals | `/api/v1/goals` | Week 8 |
| Gym Mode & Macros | `/api/v1/gym` | Week 9 |
| Family Groups | `/api/v1/family` | Week 9 |
| Notifications | `/api/v1/notifications` | Week 9–10 |
| Reports | `/api/v1/reports` | Week 8–9 |
| AI Explanations | `/api/v1/explanations` | Week 9 |
| Admin & Audit | `/api/v1/admin` | Week 11 |

OpenAPI interactive docs (when backend is running): `/swagger-ui.html` and `/v3/api-docs`.
