# Time Tracker Mobile

Employee app for clocking in and out, managing breaks, and viewing shifts and history. Built with Expo SDK 58, React Native and expo-router.

## Screens

- Login
- Clock
- Shifts
- History
- Profile

## Requirements

- Node.js and npm
- Expo Go (SDK 58) on a phone, on the same Wi-Fi network as the computer
- The backend running (see ../backend/README.md)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create the env file from the example:

   ```bash
   copy .env.example .env
   ```

3. Open .env and set EXPO_PUBLIC_API_URL to your computer's LAN IP, for example http://192.168.1.10:3000. Do not use localhost, a real phone cannot reach it.

4. Start the app:

   ```bash
   npx expo start --lan
   ```

5. Scan the QR code with Expo Go.

If Metro shows odd cache errors, restart with:

       npx expo start --lan --clear

## Scripts

- npm start: start the Expo dev server
- npm run android: start and open on Android
- npm run ios: start and open on iOS
- npm run web: start the web version
- npm run lint: run Expo lint

## Environment variables

- EXPO_PUBLIC_API_URL: base URL of the backend API

## Demo accounts

See the main README at the repository root.
