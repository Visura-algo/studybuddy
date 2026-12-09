# StudyBuddy mobile

## Today: installable PWA (Android + iOS, no app-store account needed)
The web app at the project root is a **Progressive Web App**:

- `manifest.webmanifest` + `icon.svg` → "Add to Home Screen" on Android & iOS
- `sw.js` service worker → full offline use after first load
- Responsive layout with a mobile bottom navigation bar

Serve it over HTTPS (any static host, e.g. `npx serve .` locally / free tiers)
then on your phone: Chrome → **Install app**, or Safari → **Add to Home Screen**.

## Next: native wrappers with Capacitor (config ready)
`capacitor.config.ts` is included. To build store apps later:

```bash
npm i @capacitor/core @capacitor/cli   # one-time, free
npx cap add android                     # needs Android Studio (free)
npx cap add ios                         # needs macOS + Xcode (Apple Developer account is PAID — owner's decision)
npx cap sync
```

The same web code is reused unchanged — all features (offline, sync-ready data
model, EN/SI/TA) carry over. Native builds are **not** claimed complete until
SDKs are installed and the apps are compiled and tested on devices/emulators;
see `../BLOCKERS.md`.
