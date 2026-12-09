import type { CapacitorConfig } from '@capacitor/cli';

// StudyX wraps the root web app (../index.html) as-is.
// Run: npm i @capacitor/core @capacitor/cli && npx cap add android|ios && npx cap sync
const config: CapacitorConfig = {
  appId: 'com.studyx.app',
  appName: 'StudyX',
  webDir: '..',
  server: { androidScheme: 'https' },
  ios: { contentInset: 'always' },
};

export default config;
