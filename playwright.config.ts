import { defineConfig } from '@playwright/test'

const integration = process.env.FIREBASE_INTEGRATION === 'true'
export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: false,
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4178', browserName: 'chromium', actionTimeout: 15000 },
  webServer: {
    command: 'npm run dev -- --port 4178 --strictPort',
    url: 'http://127.0.0.1:4178',
    reuseExistingServer: false,
    env: integration ? {
      VITE_FIREBASE_API_KEY: 'demo-key',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo-sonia.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'demo-sonia',
      VITE_FIREBASE_STORAGE_BUCKET: 'demo-sonia.firebasestorage.app',
      VITE_FIREBASE_APP_ID: 'demo-app',
      VITE_USE_EMULATORS: 'true',
    } : {
      VITE_FIREBASE_API_KEY: '',
      VITE_FIREBASE_AUTH_DOMAIN: '',
      VITE_FIREBASE_PROJECT_ID: '',
      VITE_FIREBASE_STORAGE_BUCKET: '',
      VITE_FIREBASE_APP_ID: '',
      VITE_USE_EMULATORS: 'false',
    },
  },
})
