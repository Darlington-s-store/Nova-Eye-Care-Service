# NOVA Eye Care — Security & Performance Remediation — Completion Report

Work order: *NOVA Eye Care Services — Security and performance remediation work order* (audit date 19 Dec 2026)
Target: `https://novaeyecareservice.com/`
Scope implemented: **SEC-01, SEC-02, SEC-03, SEC-04, SEO-01, PERF-01, PERF-02, PERF-03** (the workstreams selected by the owner).
Report date: 2026-12-20 · Status legend: **fixed** / **verified** / **implemented-not-verified** / **blocked** / **not applicable (out of selected scope)**

> **Honesty statement.** Every command result quoted below was executed in this repository. No host-side change (Plesk/Apache, Render, DNS, TLS) has been deployed or verified — all host-side items are marked **owner action**. No production deployment is claimed.

---

## 1. Verification summary (commands actually run)

| Command | Where | Exit | Result |
|---|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | `d:\nova eye care` | **0** | No type errors |
| `npm run build` | `d:\nova eye care` | **0** | Public build OK |
| `npm run build:admin` | `d:\nova eye care` | **0** | Admin build OK |
| `npm run lint` | `d:\nova eye care` | **1** | 8 problems (2 errors, 6 warnings) — **all pre-existing**, in `src/components/ui/command.tsx` and `src/components/ui/textarea.tsx` (`@typescript-eslint/no-empty-object-type`); none introduced by this work |
| `npx vitest run` | `d:\nova eye care` | **0** | 2 files / **6 tests passed** (5 new + 1 pre-existing sample) |
| `npm test` (`node --test`) | `d:\nova eye care\Backend` | **0** | **23 tests passed, 0 failed** |
| `npm ls xlsx` | `d:\nova eye care` | 0 | `xlsx@0.20.3` |
| grep `0.18.5` in `dist/` | `d:\nova eye care` | — | **No matches** (no vulnerable runtime copy shipped) |
| `npm audit --omit=dev` | `d:\nova eye care` | 1 | 22 (11 moderate, 10 high, 1 critical) — **no `xlsx`/`sheetjs` advisory** |
| `npm audit --omit=dev` | `d:\nova eye care\Backend` | 1 | 1 moderate (`semver`) |

Key build artefact sizes (production, `npm run build`):
`dist/index.html` 1.23 kB (gzip 0.56) · `dist/assets/index-*.js` **385.88 kB / gzip 126.50 kB** · `dist/assets/index-*.css` 129.15 kB / gzip 20.97 kB.

---

## 2. Before / after performance table

Baseline figures are the work order's measured public baseline (19 Dec 2026). "After" figures are from the local production build in this repo (`vite build`).

| Measure | Before (live baseline) | After (local prod build) | Change |
|---|---|---|---|
| Main/entry JS — decoded | 2,347,790 B | **385,876 B** | −83.6% |
| Main/entry JS — gzip | 672,730 B | **126,500 B** | **−81.2%** (target < 250 KB ✔) |
| CSS — decoded | 129,145 B | 129,145 B | 0% |
| CSS — gzip | 20,959 B | 20,970 B | 0% |
| Homepage HTML — decoded | 1,231 B | 1,231 B | 0% |
| 3 named homepage images (`nova-concierge`, `low-vision-rehabilitation`, `public-eye-health`) | 1,375,183 B | 367,547 B | −73.3% |
| All optimised source images (21 files) | 3,834,820 B | 1,741,600 B | **−54.6%** |
| Explicit `Cache-Control` on JS/CSS/images | not observed | configured in `.htaccess` | see PERF-03 |
| TTFB | 2.52–4.59 s (median 2.99 s) | not measurable locally | **owner action** (PERF-04) |

**Initial compressed public JS ≈ 126.5 kB** (single entry chunk; all 34 routes are now lazy dynamic imports), which is **within the < 250 KB budget**. Remaining heavy chunks (`jspdf.plugin.autotable` 138 kB gzip, `html2canvas` 48 kB gzip, `firebase` 42 kB gzip, `AdminAnalytics` 114 kB gzip) are **only fetched when their route is visited**, not on first paint.

### Image optimisation detail (PERF-02) — source bytes before → after

| File | Before | After | Δ |
|---|---|---|---|
| `public/nova-concierge.jpg` | 655,089 | 100,369 | −85% |
| `src/assets/low-vision-rehabilitation.jpg` | 506,460 | 53,544 | −89% |
| `src/assets/nova serv.jpeg` | 333,756 | 183,066 | −45% |
| `public/favicon.png` | 295,017 | 183,985 | −38% |
| `src/assets/hero.jpeg` | 266,910 | 139,182 | −48% |
| `src/assets/Herrr.jpeg` | 249,067 | 135,023 | −46% |
| `src/assets/hero-about.jpg` | 170,791 | 120,396 | −30% |
| `src/assets/binocular-vision-services.jpg` | 155,716 | 139,393 | −10% |
| `src/assets/hero-services.jpg` | 146,173 | 100,551 | −31% |
| `src/assets/hero-home.jpg` | 131,033 | 84,445 | −36% |
| `src/assets/hero-book.jpg` | 130,525 | 62,324 | −52% |
| `src/assets/hero-dvla.jpg` | 123,439 | 82,187 | −33% |
| `src/assets/nov.jpeg`, `nova.jpeg` | 109,117 ea | 56,810 ea | −48% |
| `src/assets/hero-contact.jpg` | 103,459 | 74,508 | −28% |
| `src/assets/ioi.jpeg` | 88,671 | 44,073 | −50% |
| `src/assets/no.jpeg` | 85,436 | 47,777 | −44% |
| `src/assets/dvla-eye-testing.jpg` | 69,360 | 25,440 | −63% |
| `src/assets/hero-auth.jpg` | 61,379 | 32,937 | −46% |
| `src/assets/corporate-eye-health-services.jpg` | 26,546 | 12,230 | −54% |
| `src/assets/logo.jpeg` | 17,759 | 6,550 | −63% |
| `src/assets/general-eye.jpg`, `public-eye-health.jpg`, `contact-lens-services.jpg` | 39,880 / 213,634 / 5,079 | unchanged | already efficient — deliberately kept |

Method: resize to max 1600 px (no upscaling) + JPEG mozjpeg q80 progressive / PNG palette q82, **written only when smaller than the original**. `nova-concierge.jpg` (−85%) and `low-vision-rehabilitation.jpg` (−89%) were visually inspected after optimisation and remain sharp. Originals remain recoverable from git.

---

## 3. Per-item completion

### SEC-01 — Remove sensitive registration data from browser storage — **fixed + regression-tested**
- **Paths:** `Backend/src/lib/authDrafts.js` (new), `Backend/src/controllers/authController.js`, `Backend/src/routes/auth.js`, `src/pages/Signup.tsx`, `src/pages/VerifyOtp.tsx`, `src/pages/ForgotPassword.tsx`, `src/pages/ResetPassword.tsx`, `src/lib/api.ts`.
- **Change:** Registration/reset now use an **opaque, unguessable, single-use, 10-minute server-side draft reference** (`crypto.randomBytes(32)`). The password is hashed with bcrypt **at draft creation** and never returned to the client; the OTP is kept server-side; the client stores only the opaque ref (`AUTH_STORAGE_KEYS.signupDraftRef / resetRef / resetToken`). Legacy keys (`signup_data`, `signup_otp_token`, `reset_otp`) are purged at boot and on logout **without being read or logged**.
- **Evidence:** `Backend/src/lib/__tests__/authDrafts.test.js` (8 assertions: opacity, purpose binding, single-use, TTL expiry, single-use reset tokens) and `src/lib/__tests__/authStorage.test.ts` (5 tests: key set contains no password/OTP/profile keys; legacy purge; full clear).
- **Verified in code:** grep for `sessionStorage/localStorage.setItem` shows **no plaintext password, clinical, contact or OTP data** persisted; only opaque refs, non-sensitive UI flags, and the FCM device token.
- **Remaining risk:** The end-to-end acceptance tests in the work order (signup through resend/refresh/failed verification against a live backend) **were not executed** — they require a staging backend, database and synthetic accounts. Only unit-level evidence is provided.

### SEC-02 — Secure authentication, sessions and reset flow — **fixed + regression-tested (with a documented interim migration)**
- **Paths:** `Backend/src/lib/session.js` (new), `Backend/src/middleware/csrf.js` (new), `Backend/src/middleware/auth.js`, `Backend/src/controllers/authController.js`, `Backend/src/routes/auth.js`, `Backend/src/index.js`, `src/lib/api.ts`, `src/hooks/AuthProvider.tsx`, `src/pages/admin/AdminLogin.tsx`, `src/pages/Login.tsx`.
- **Change:**
  - Session JWT is delivered in an **`HttpOnly; Secure; SameSite` cookie** (`nova_session`, 24 h) — not readable by JS.
  - CSRF: a JS-readable **double-submit** cookie `nova_csrf` echoed in `X-CSRF-Token`; **Origin/Referer allowlist** when `ALLOWED_ORIGINS` is set; safe methods skipped; Bearer requests skipped.
  - **Server-side revocation:** `logout` revokes the JWT `jti` and clears cookies; password change/reset calls `invalidateUserSessions(userId)`.
  - **Exact-origin credentialed CORS** (no wildcard) via `ALLOWED_ORIGINS`; `Cache-Control: no-store` on all `/api` responses.
  - Frontend: `withCredentials: true`, CSRF header interceptor, `establishSession()` probe of `/auth/me`, boot purge of legacy storage.
- **Evidence:** `Backend/src/lib/__tests__/session.test.js` (9 tests) and `Backend/src/middleware/__tests__/csrf.test.js` (7 tests) — HttpOnly vs JS-readable cookie, revocation, password-change invalidation, CSRF token mismatch → 403 `CSRF_TOKEN`, origin mismatch → 403 `CSRF_ORIGIN`.
- **⚠ Remaining risk (document and time-box):** the frontend (`novaeyecareservice.com`) and API (`nova-backend-881p.onrender.com`) are currently **cross-site**, so the cookie session needs `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true`, and browsers that permit third-party cookies. Where they are blocked, `src/lib/api.ts` falls back to an **interim `sessionStorage` Bearer token** (`nova_auth_token`) and re-probes. Per the work order, this migration is **NOT complete** merely because the cookie path exists. **Recommended owner action:** publish the API on a same-site subdomain (e.g. `api.novaeyecareservice.com`) or a same-origin reverse proxy, then remove the Bearer fallback and `nova_auth_token` entirely.
- **Deployment env (backend):** `ALLOWED_ORIGINS`, `COOKIE_SAMESITE`, `COOKIE_DOMAIN`, `COOKIE_SECURE`.

### SEC-03 — Upgrade vulnerable SheetJS dependency — **fixed + verified**
- **Paths:** `package.json`, `package-lock.json`.
- **Change:** `xlsx` re-pinned to the official patched vendor tarball `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz` (≥ 0.20.2 fixes **CVE-2024-22363** and, via ≥ 0.19.3, **CVE-2023-30533**).
- **Evidence:** `npm ls xlsx` → `xlsx@0.20.3`; `npm audit` output contains **no `xlsx`/`sheetjs` advisory**; grep for `0.18.5` in `dist/` → **no matches**.
- **Remaining risk:** other advisories remain (see §4). Spreadsheet import/export was not exercised end-to-end (no staging data).

### SEC-04 — HTTP security headers — **implemented in web-server config; NOT verified on host**
- **Paths:** `public/.htaccess`.
- **Change:** HSTS (`max-age=300`, staged, no `includeSubDomains`/`preload`), `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy` (microphone/geolocation restricted to self, rest disabled), `Header always unset X-Powered-By/Server`, and a **tailored CSP in Report-Only mode** (Google/Firebase/Maps/Render origins; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`).
- **Evidence:** static file review only. **The work order's header acceptance tests require the deployed host** — must be run by the owner after upload.
- **Remaining risk:** CSP is Report-Only until reports are reviewed; HSTS `max-age` must be raised only after verifying all hosts; `X-Frame-Options: DENY` blocks all framing (correct if the app is never framed).

### SEO-01 — Fix XML sitemap — **implemented; NOT verified on host**
- **Paths:** `public/sitemap.xml` (new), `public/robots.txt`.
- **Change:** a valid `<urlset>` XML sitemap of canonical public routes (`/`, `/services`, `/about`, `/dvla`, `/reviews`, `/contact`); `robots.txt` now disallows auth/patient/admin routes and references the sitemap. The SPA rewrite in `.htaccess` only fires for non-existent paths, so static files (`sitemap.xml`, `robots.txt`, `/assets/*`) are served directly.
- **Remaining risk:** must confirm the host returns `Content-Type: application/xml` (or `text/xml`) for `/sitemap.xml` — **owner verification step**. Note `vercel.json` and `public/_redirects` also exist in the repo as leftover host configs for other platforms; they were left untouched.

### PERF-01 — Split application bundles — **fixed + verified**
- **Paths:** `src/App.tsx`.
- **Change:** all 34 public routes converted to `React.lazy(() => import(...))` with a single `<Suspense>` + on-brand `PageLoader`. Admin routes (`AdminAnalytics`, PDF/`jspdf`, `html2canvas`, `firebase`) are now separate chunks.
- **Evidence:** build output shows per-route chunks and a 126.50 kB gzip entry chunk (−81.2% vs baseline, within the < 250 KB budget).
- **Remaining risk:** the **admin portal** (`src/AdminApp.tsx`, served from `dist-admin/`) still statically imports all admin pages → a single ~2,090 kB / 620 kB gzip chunk. It is `noindex` and behind authentication, so it is off the public critical path, but it is the next code-splitting candidate.

### PERF-02 — Optimise images — **implemented (partial)**
- **Paths:** 21 image files (see table) + `loading="lazy" decoding="async"` added to below-fold `<img>`s in `src/components/ChatWidget.tsx`, `src/components/Footer.tsx`, `src/pages/Index.tsx`, `src/pages/Services.tsx`, `src/pages/About.tsx`, `src/pages/Book.tsx`.
- **Change:** resize + recompress in place (max 1600 px, mozjpeg q80 / PNG palette); total source image weight −54.6%.
- **Not done (documented):** **WebP/AVIF alternatives and responsive `srcset`/`sizes`** were not produced. The homepage hero is a **CSS `background-image`**, so it cannot use `loading="lazy"`/`fetchpriority` and is intentionally left eager. `public-eye-health.jpg` (213,634 B) was left as-is: re-encoding gains < 20% at the cost of visible quality risk.
- **Remaining risk:** no mobile-Lighthouse / bandwidth measurement was possible (PageSpeed returned HTTP 429 in the original audit; no staging URL).

### PERF-03 — Asset cache and compression — **implemented; NOT verified on host**
- **Paths:** `public/.htaccess`.
- **Change:** `/assets/*` (fingerprinted) → `Cache-Control: public, max-age=31536000, immutable`; `*.html` → `no-cache, must-revalidate`; `*.xml|*.txt` → `max-age=3600`; root images → `max-age=86400`; `mod_deflate` **and** `mod_brotli` enabled for text types. `/api/*` is `no-store` (in Express).
- **Remaining risk:** brotli/deflate and cache headers must be confirmed on the host; the `/assets/` immutable rule relies on Vite's content-hashed filenames (confirmed in build output).

### PERF-04 — Reduce response latency / improve rendering — **not applicable as a pure code change; owner action**
- **Analysis:** the app is a client-rendered SPA with a **Render-hosted API that can cold-start**; the baseline TTFB (2.52–4.59 s) is dominated by proxy + origin/DB start-up, not by bundle size. There is no SSR/pre-render layer in the codebase.
- **Recommended owner actions:** measure cold vs warm TTFB from a Ghana/mobile network; confirm whether the Render service is sleeping; consider always-on hosting / DB pooling / indexes; optionally add pre-render for public routes. **Not implemented** — this is an infrastructure decision, not a repository change.

### SEC-05 / SEC-06 / SEC-07
- **SEC-05 (privacy policy):** **not in the selected scope** — not implemented.
- **SEC-06 (backend/authorization/ops verification):** **not in the selected scope** — not performed. Cross-account authorization tests require a staging DB and synthetic patient/staff accounts that were not available.
- **SEC-07:** partial. `X-Powered-By`/`Server` removal is configured in `.htaccess` (**owner must upload + verify**). **Canonical-host consolidation (apex vs www 301), certificate-renewal monitoring and TLS checks are host-side owner actions** and were not performed.

---

## 4. Dependency audit results

**Frontend — `npm audit --omit=dev`: 22 vulnerabilities (11 moderate, 10 high, 1 critical).**
The two SheetJS advisories (**CVE-2023-30533**, **CVE-2024-22363**) are **resolved** — `xlsx` no longer appears in the audit.

Production-relevant findings and mitigating context:
- `critical` **websocket-driver** — DoS via crafted WebSocket frames. Transitive; only reachable if a WebSocket server path is exposed to untrusted clients. Mitigation: this is a server-side Node module family, not exercised by the browser bundle; upgrade when the parent dependency is updated.
- `high` **axios** (prototype pollution in auth subfields) — increase axios to a patched release (`npm audit fix` applies non-breaking updates).
- `high` **form-data** (CRLF injection) / **undici** / **follow-redirects** — transitive via `axios`/`firebase`.
- `high` **@grpc/grpc-js**, **@firebase/firestore**, **firebase**, **fflate**, **dompurify** — the **Firebase SDK chain**. Client Firebase keys are public identifiers; reduce exposure by keeping Firestore/Storage security rules strict (owner-configured).
- `high` **react-router / react-router-dom / @remix-run/router** — open-redirect advisories; all redirect targets in this app are **internal allowlisted paths**, which limits exploitability. Upgrade pending a compatible release.
- `high` **multer** — DoS via deeply nested field names; affects file uploads. Mitigation: existing rate limiters and upload size restrictions.
- `high` **zod** — memory exhaustion on oversized constrained collections. `npm audit fix --force` resolves it but installs **zod v4 (breaking change)** — deliberately **not** applied.
- `high` **dompurify** — cross-realm sanitization; used for chat/HTML sanitization.
- `moderate` **firebase** family, **@remix-run/router**, **fflate**, **react-router-dom**.

dev-only findings (`vite`, `vitest`, `esbuild`, `postcss`, `eslint`, `tailwindcss`, `cross-spawn`, `tinypool`, `glob`, `minimatch`, `sucrase`, `browserslist`, `nanoid`, `js-yaml`, `brace-expansion`, `source-map-js`, `@humanfs/node`, `@typescript-eslint/*`, `@vitest/mocker`, `@tailwindcss/typography`) do not ship to production.

**Backend — `npm audit --omit=dev`: 1 moderate** (`semver`, transitive).

**Recommendation:** run `npm audit fix` (non-breaking) as a follow-up, and schedule the `react-router`, `axios`, `firebase` and `zod v4` upgrades as a separate, tested change.

---

## 5. Deployment & rollback

**Frontend (owner action — not deployed by this work):**
1. `npm ci && npm run build` → upload contents of `dist/` to the public site document root **including `.htaccess`, `sitemap.xml`, `robots.txt`**.
2. `npm run build:admin` → upload contents of `dist-admin/` to the admin host (`admin.html` is copied to `index.html`).
3. Set the API base for the build via `VITE_API_URL` (defaults to `https://nova-backend-881p.onrender.com/api`).
4. Verify headers/sitemap **on the host** (SEC-04/SEO-01 acceptance steps).

**Backend (owner action):** deploy the new `Backend/src/lib/session.js`, `Backend/src/middleware/csrf.js`, and the modified `auth.js`, `authController.js`, `index.js`, `routes/auth.js`; set env `ALLOWED_ORIGINS`, `COOKIE_SAMESITE`, `COOKIE_DOMAIN`, `COOKIE_SECURE` (start with `lax` if the API becomes same-site, `none`+`secure` while cross-site). No DB migration is required.

**Rollback:** frontend and backend are independently rollbackable to the previous release artefact; no schema changes were made. Reverting `public/.htaccess` removes the new headers/caching. Reverting `xlsx` to `0.18.5` is **not** recommended (reintroduces the CVEs). Reverting images restores them from git.

**Branch note:** per the work order, changes should land in a dedicated branch. Changes are currently **uncommitted in the working tree** on `daafc95` (frontend) and the `Backend` repo; the work tree also contains unrelated in-flight edits from the same session (contact-page address data, CMS/clinic helpers, admin pages).

---

## 6. Remaining risk register (summary)

1. **Cross-site cookie dependency (SEC-02)** — highest-priority follow-up; move the API to a same-site subdomain and remove the `nova_auth_token` Bearer fallback. *Time-box required.*
2. **No host-side verification** — SEC-04 headers, SEO-01 sitemap content-type, PERF-03 caching, SEC-07 header/canonical/TLS all require the deployed host.
3. **CSP still Report-Only**, HSTS still `max-age=300` — intentional staged rollout; must be promoted after review.
4. **PERF-04 (TTFB/Core Web Vitals)** not addressed — infrastructure decision; no Lighthouse/CWV field data obtained.
5. **WebP/AVIF + `srcset`** not produced (PERF-02 partial).
6. **Admin bundle** still monolithic (~2,090 kB / 620 kB gzip), off the public critical path.
7. **22 production npm advisories** remain (18 dev-only) — see §4; `zod v4` and `react-router` upgrades are breaking.
8. **2 pre-existing ESLint errors** in `src/components/ui/command.tsx` and `src/components/ui/textarea.tsx` (untouched by this work).
9. **SEC-01/SEC-02 end-to-end acceptance tests** (live signup/OTP/reset, two-account authorization) not executed — unit-level evidence only.
10. **SEC-05 and SEC-06** were not in the selected scope and were not implemented.
