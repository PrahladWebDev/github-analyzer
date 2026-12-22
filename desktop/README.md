# GitHub Analyzer — Windows desktop (Electron)

Wraps the existing `../frontend` web app in an Electron shell. The backend is unchanged: the app serves the
built frontend from a private `app://` scheme and forwards `/api/*` to the hosted API
(`https://ghanalyzer.prahladsingh.in`, same as the mobile app). Change it with the `GHANALYZER_API`
environment variable or the `API_BASE` line in `src/main.js`.

## Run locally (any OS)

```bash
cd desktop
npm install
npm start          # builds ../frontend, then opens the app
npm run dev        # instead: use the Vite dev server (run `npm run dev` in ../frontend first)
```

## Build for Windows (run these on a Windows machine)

```bash
npm run dist:exe     # release/GitHub Analyzer Setup 1.0.1.exe  (installer for direct download / testing)
npm run dist:store   # release/GitHub Analyzer 1.0.1.appx        (upload to Microsoft Store)
```

The Store package needs Windows because electron-builder uses the Windows SDK to pack it. No Windows PC?
Use the GitHub Actions workflow `.github/workflows/desktop-windows.yml` (Actions tab > Run workflow) and
download the artifact.

## Publish to the Microsoft Store

1. Register at Partner Center (one-time fee) and reserve the app name.
2. In Partner Center open **Product management > Product identity** and copy three values into
   `desktop/package.json` under `build.appx`:
   - `identityName`  <- Package/Identity/Name
   - `publisher`     <- Package/Identity/Publisher (looks like `CN=xxxxxxxx-xxxx-...`)
   - `publisherDisplayName` <- Package/Properties/PublisherDisplayName
   `npm run dist:store` refuses to run until these are filled in.
3. Run `npm run dist:store`, then create a submission and upload the `.appx` from `release/`.
   Do not sign it yourself: the Store signs the package.
4. Fill in the listing: description, screenshots (at least one, 1366x768 or larger), age rating, and a
   privacy-policy URL. The app sends usernames you type to your backend, so the policy should say so.
5. Bump `version` in `package.json` for every new submission (Store needs a higher version each time).

## Notes

- Tile and logo images are in `build/appx/`; the installer icon is `build/icon.ico`.
- The desktop app shows the web UI in the cream theme by default (same look as the mobile app). Other themes stay available in the theme picker.
- If the machine has no WebGL, the animated background is skipped and everything else works.
- **Sign in with GitHub** opens a small sign-in window. When GitHub sends it back with the token, the
  window closes and the app is signed in, the same as on the website. The server's `APP_URL` stays the
  website address; nothing changes on the backend.
