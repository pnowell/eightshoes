# eightshoes.org

Static site for **eightshoes.org**, hosted on GitHub Pages for **EPUB Listener** (`org.eightshoes.epublistener`).

## Contents
- `CNAME` — binds GitHub Pages to `eightshoes.org`.
- `.nojekyll` — disables Jekyll so GitHub Pages serves hidden directories like `.well-known/`.
- `.well-known/assetlinks.json` — Android App Links verification for `org.eightshoes.epublistener`.
- `index.html` — minimal homepage.
- `privacy.html` — privacy policy for the Google OAuth consent screen (`drive.file` scope).
- `epublistener/join.html` + `epublistener/join.js` — invite deep-link landing page for `#30` (`https://eightshoes.org/epublistener/join.html?file=<name>.elset.json`).
- `styles.css` — shared stylesheet (light/dark aware).

*(Planned for `#30` Phase 3: `epublistener/picker.html` will be added here once the Google Picker API key is created.)*

## Publishing to GitHub Pages

1. Create a **public** repository named `pnowell/eightshoes` and push this repo:
   ```bash
   gh repo create pnowell/eightshoes --public --source=/Users/pnowell/code/TTS/eightshoes --push
   ```
2. In GitHub: **Settings → Pages**:
   - **Source**: Deploy from a branch
   - **Branch**: `main` / `/ (root)`
   - **Custom domain**: `eightshoes.org` (auto-detected from `CNAME`)
   - Enable **Enforce HTTPS** once DNS finishes propagating and GitHub issues the TLS certificate.

## DNS Records for `eightshoes.org`

Add these records at your domain registrar:

| Type | Host / Name | Value |
| :--- | :--- | :--- |
| `A` | `@` | `185.199.108.153` |
| `A` | `@` | `185.199.109.153` |
| `A` | `@` | `185.199.110.153` |
| `A` | `@` | `185.199.111.153` |
| `AAAA` | `@` | `2606:50c0:8000::153` |
| `AAAA` | `@` | `2606:50c0:8001::153` |
| `AAAA` | `@` | `2606:50c0:8002::153` |
| `AAAA` | `@` | `2606:50c0:8003::153` |
| `CNAME` | `www` | `pnowell.github.io.` |

## Verification After DNS Propagates
- `https://eightshoes.org/` loads the homepage over HTTPS.
- `https://eightshoes.org/.well-known/assetlinks.json` returns HTTP 200 with `application/json` (not 404 — confirms `.nojekyll` is working).
- `https://eightshoes.org/privacy.html` loads cleanly.
- `https://eightshoes.org/epublistener/join.html?file=test_a1b2.elset.json&name=Sample%20Notes` renders the invite card cleanly.

## Android Signing Fingerprint Note
`.well-known/assetlinks.json` currently lists the SHA-256 fingerprint of the local Android debug keystore (`FE:68:AB:6C:...`). When publishing with a dedicated release keystore or Google Play App Signing, add that signing certificate's SHA-256 fingerprint to the `sha256_cert_fingerprints` array.

## Security Notes
- All HTML pages enforce a strict Content Security Policy via `<meta http-equiv="Content-Security-Policy">` (`default-src 'self'`, `script-src 'self'`, `style-src 'self'`, no `'unsafe-inline'`, no third-party CDNs).
- `epublistener/join.js` strictly allowlists `file` against `/^[A-Za-z0-9._-]{1,160}\.elset\.json$/`, renders dynamic text only via `textContent`, and emits only `epublistener://join?...` deep links.
- `TODO(security)`: GitHub Pages does not support custom HTTP response headers, so `X-Frame-Options` / CSP `frame-ancestors` cannot be set there. If interactive pages handling OAuth tokens (such as `picker.html` in `#30` Phase 3) require clickjacking headers, consider serving those pages from Cloudflare Pages with a `_headers` file.
