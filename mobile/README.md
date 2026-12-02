# DevDeck mobile

The DevDeck app for iOS and Android, built with Expo (React Native) and Expo Router. It talks to the same backend as the website (`../backend`) and has the same features and look.

## Run it

1. Start the backend and database as in the root README (`npm run db`, then `npm --prefix backend run dev`).
2. Configure the app:
   ```bash
   cd mobile
   cp .env.example .env
   ```
   On a real phone, `localhost` is the phone, so set `EXPO_PUBLIC_API_URL` to your computer's LAN address, for example `http://192.168.1.20:8080`. Set `EXPO_PUBLIC_WEB_URL` to the public website so shared links point there.
3. Install and start:
   ```bash
   npm install
   npx expo start          # then press i (iOS simulator), a (Android) or scan the QR code with Expo Go
   npx expo start --web    # browser preview
   ```

Type-check with `npm run typecheck`. To install it on a phone without your computer (deployed backend, APK, TestFlight or Expo Go), follow [DEPLOY.md](DEPLOY.md).

## Google sign-in

OAuth for native apps with PKCE (RFC 8252 / RFC 7636). The session token never travels in a URL.

1. The app makes a random `state` and a PKCE verifier and keeps them in secure storage (`src/lib/pkce.ts`).
2. It opens `GET /api/auth/google/mobile?redirect_uri=..&state=..&code_challenge=..&code_challenge_method=S256` in the system browser. The backend checks the redirect against a fixed allowlist, keeps the request in the browser session, and sends the browser to Google with passport's own OAuth nonce and an account chooser.
3. After Google, the browser comes back to `devdeck://auth?code=..&state=..` (or `exp://<LAN address>/--/auth` in Expo Go during development). The code works once and expires after 2 minutes.
4. The app accepts the redirect only if `state` matches the sign-in it started, then `POST /api/auth/mobile/token` with the code and verifier. The response is `{ token }`, the signed session id, kept in the iOS Keychain / Android Keystore (`expo-secure-store`).
5. The app sends `Authorization: Bearer <token>` on every request, so every existing route works unchanged.

Allowed redirects: `devdeck://auth` always. Outside production also Expo Go and the web preview on localhost. Anything else must be listed exactly in `MOBILE_REDIRECT_URIS` on the backend.

No change is needed in the Google Cloud console: the callback URL is the backend's existing one.

## Screens

| App | Web |
| --- | --- |
| `/` welcome | Landing page |
| `/login` | Login |
| `/dashboard` tabs: Overview, Account, Resume, Linked, Projects | Dashboard sidebar pages |
| `/u/<username>` card, badges, LeetCode contests, heatmap | Card page |
| `/p/<username>` | Portfolio page |
| `/explore` | Explore |

## Where mobile differs from the web

- **Download PNG** is **Save image**: the card is captured as a PNG and opened in the share sheet (Save Image, Files, any app). On web preview it downloads.
- **Copy share link** is **Share link** (native share sheet with the same `/api/share/<username>` preview link). **Copy link** still copies the card link.
- **Photos** come from the photo library with cropping (square avatar, 3:1 banner). **Resume** uses the document picker (PDF only).
- The sidebar is a bottom tab bar; Log out is on the Account tab.
- Confirmations use the native alert.
- Small grey text uses the darker grey (#6b6963) that the web landing page uses, so it meets WCAG AA contrast.
