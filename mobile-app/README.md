# SugarSense AI Mobile App (Expo / React Native)

Week 10 foundation connected to the shared Spring Boot `/api/v1` backend using **Bearer JWT + rotated refresh token stored in `expo-secure-store`**.

## Run Locally
```bash
cd mobile-app
cp .env.example .env
npm install
npx expo start
```

- Android Emulator API URL: `http://10.0.2.2:8080/api/v1`
- Physical phone on Wi-Fi: set `EXPO_PUBLIC_API_BASE_URL=http://<YOUR_PC_LAN_IP>:8080/api/v1`

## Included Screens & Modules
- `app/_layout.tsx` — Root Expo Router stack wrapped in `MobileAuthProvider`
- `app/index.tsx` — Dashboard with **Two Sugar Meters** (`Unknown` stays `Unknown`), voice readout (`expo-speech`), and reminder permission (`expo-notifications`)
- `app/login.tsx` — Email login + isolated Guest session
- `app/scanner.tsx` — Barcode lookup (never auto-logs consumption)
- `src/services/api.ts` — Shared REST client (`X-Client-Platform: ANDROID`)
- `src/services/device.service.ts` — Notifications + Tamil/English speech guidance
- `assets/icon.png` — Exact `1024×1024` SugarSense AI app icon
