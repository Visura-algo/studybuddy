import type { CapacitorConfig } from '@capacitor/cli';

// StudyBuddy wraps the root web app (../) as-is — same accounts, same Supabase
// backend, same sync. Package ID is FIXED from the first public release:
// com.studybuddy.app (do not change after release; see ANDROID_BUILD_GUIDE.md).
const config: CapacitorConfig = {
  appId: 'com.studybuddy.app',
  appName: 'StudyBuddy',
  // Staged by scripts/prepare-www.js from the repo root (the app shell +
  // js/ + assets/ only). Run `npm run sync` in this folder before building.
  webDir: 'www',
  server: { androidScheme: 'https' },
  ios: { contentInset: 'always' },
};

export default config;
