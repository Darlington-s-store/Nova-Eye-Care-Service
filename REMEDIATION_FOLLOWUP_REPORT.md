# NOVA Eye Care — Follow-up Remediation Report

Work order: *NOVA Eye Care Services — Follow-up Remediation Report* (retest 19 December 2026)
Target: `https://novaeyecareservice.com/`
Scope implemented in this repository: **P-01, P-02, P-03, P-04, P-05, A-01 (in-code), S-01, S-03** and the in-repo parts of **S-02**.
Report date: 2026-12-20 · Status legend: **fixed** · **implemented-not-verified** · **owner action** · **not applicable**

> **Honesty statement.** Every result quoted below was produced by commands run in this repository (`d:\nova eye care`). **No host-side change has been deployed or verified** — nothing on Plesk/Apache, Render, DNS or TLS has been touched. Items that depend on a server/deployment are marked **owner action** and are *not* claimed as fixed. No production Lighthouse or Core Web Vitals figure is claimed; the performance numbers below are local build measurements unless stated otherwise.

---

## 1. Verification summary (commands actually run)

| Command | Where | Exit | Result |
|---|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | `d:\nova eye care` | **0** | No type errors |
| `npm run build` | `d:\nova eye care` | **0** | Public build OK — AVIF/WebP variants emitted |
| `npm run build:admin` | `d:\nova eye care` | **0** | Admin build OK |
| `npm run lint` | `d:\nova eye care` | **1** | 8 problems (2 errors, 6 warnings) — **all pre-existing**, in `src/components/ui/command.tsx` and `src/components/ui/textarea.tsx`; none introduced by this work |
| `npx vitest run` | `d:\nova eye care` | **0** | 2 files / **6 tests passed** |
| `npm ls xlsx` (S-03 check) | `d:\nova eye care` | — | **`xlsx@0.20.3`** — vulnerable `0.18.5` is **not** present |

---

## 2. Item-by-item status

### P-01 (P1) — Discover the LCP hero image immediately — **fixed (in-repo)**

**Problem:** mobile LCP 5.5 s with a 1,720 ms resource-load delay; the hero was a CSS `background-image`, so the browser only discovered it after CSS + the React bundle had run.

**Change:**
- `index.html` — added `<link rel="preload" as="image" href="/services/hero-home.jpg" fetchpriority="high" type="image/jpeg">` so the LCP image is discovered during HTML parsing.
- `src/components/Hero.tsx` — the slideshow now renders **real `<img>` elements** (not CSS backgrounds). The first slide uses the exact preloaded URL `/services/hero-home.jpg` (no duplicate fetch), `loading="eager" fetchPriority="high" decoding="sync"`, with `width`/`height` reserved (1920×1080). Later slides use `loading="lazy"`.
- `src/components/Hero.tsx` — **only the LCP slide is mounted on first paint**; the remaining carousel slides are mounted ~3.5 s later (before the first rotation). This satisfies "don't fetch all carousel slides up front".

**Before → after (hero asset):** first slide was `src/assets/hero.jpeg` (139,182 B) loaded via CSS background *after* JS ran → is now `/services/hero-home.jpg` preloaded from HTML at high priority, fetched in parallel with the document.

**Verify (owner/CI):** run Lighthouse mobile on the deployed build; the LCP element's request should start during HTML parse and the 1,720 ms resource-load delay should be gone.

---

### P-02 (P1) — Defer Google Maps — **fixed (in-repo)**

**Problem:** an initially-mounted Google Maps `<iframe>` transferred 839.9 KiB (475.4 KiB unused).

**Change:**
- `src/components/MapEmbed.tsx` (**new**) — a lightweight location **facade**. No map code loads on first paint; the iframe is created **only** when the user clicks *Load interactive map*, is instantiated **once** (guarded by a `loaded` flag), and is not re-mounted. A *Get directions* link is offered without loading the map at all.
- `src/pages/Index.tsx` — homepage location section now uses `<MapEmbed>` instead of an auto-mounted `<iframe>`.
- `src/pages/Contact.tsx` — contact page map replaced with `<MapEmbed>` (its existing "Get Directions" overlay retained).

**Before → after:** ~840 KiB of Google Maps transfer removed from initial load (≈0 until intent).

---

### P-03 (P1) — Reduce render-blocking CSS / fonts — **fixed (in-repo)**

**Problem:** the Google Fonts Inter stylesheet (~780 ms) was render-blocking, and `src/index.css` imported it with `@import` (an extra blocking round-trip).

**Change:**
- `src/index.css` — removed the blocking `@import url('https://fonts.googleapis.com/...Inter...')`; added a **system fallback stack** so text paints immediately and swaps to Inter when it arrives.
- `index.html` / `admin.html` — `preconnect` to `fonts.googleapis.com` / `fonts.gstatic.com`, then load the Inter stylesheet **non-blocking** (`rel="preload" as="style"` → `onload` swap) with a `<noscript>` fallback.

**Before → after:** fonts are no longer on the critical render path; first paint no longer waits on `fonts.googleapis.com`.

---

### P-04 (P1) — Compress and reduce first-party JS — **fixed (in-repo) + owner action**

**Problem:** entry JS served **uncompressed** (the host compressed `application/javascript` but `.js` is served as `text/javascript`); 287.7 KiB estimated unused; heavy first-party chunks (`index`, `proxy`, `NotificationBell`) loaded up front.

**Change:**
- `public/.htaccess` — `mod_deflate` **and** `mod_brotli` MIME lists now include `text/javascript`, `application/javascript`, `application/x-javascript`, `application/manifest+json`, and font types; added `Header append Vary Accept-Encoding`.
- `src/components/Layout.tsx` — the heavy first-party `ChatWidget` (speech/voice/SMS) is now **code-split and idle-loaded** (`React.lazy` + `requestIdleCallback` with a `setTimeout` fallback), so it no longer ships in the initial bundle.

**Status:** the `.htaccess` compression change is **in-repo but not deployed** → **owner action** to upload and confirm the response headers. Build-side code-splitting is verified locally (`ChatWidget` is its own 40.45 kB / 12.30 kB gzip chunk).

**Verify (owner):** `curl -H "Accept-Encoding: br,gzip" -I https://novaeyecareservice.com/assets/index-*.js` → expect `content-encoding: br|gzip` and `vary: Accept-Encoding`.

---

### P-05 (P1) — Improve image delivery (WebP/AVIF, srcset/sizes) — **fixed (in-repo)**

**Change:**
- Added `vite-imagetools` (devDependency) + `imagetools()` plugin in `vite.config.ts`; types for query imports in `src/vite-env.d.ts`.
- `src/lib/responsive-images.ts` (**new**) — build-time AVIF/WebP/JPEG `srcset` candidates per service image, with widths capped at each asset's **native** width (no upscaling).
- `src/components/ResponsiveImage.tsx` (**new**) — renders `<picture>` (AVIF → WebP → JPEG fallback), `sizes`, and reserved `width`/`height`.
- `src/pages/Index.tsx` and `src/pages/Services.tsx` — service-card images now use `<ResponsiveImage>`; lazy-loading preserved; the LCP hero is untouched (never lazy).

**Measured before → after (per asset, from `npm run build`):**

| Asset (source) | Before (JPEG) | After — widest AVIF | After — small AVIF | After — small WebP |
|---|---|---|---|---|
| `public-eye-health.jpg` | 213.63 kB | 128.18 kB (−40%) | 35.92 kB (−83%) | 31.85 kB (−85%) |
| `binocular-vision-services.jpg` | 139.39 kB | 65.41 kB (−53%) | 65.41 kB | 52.55 kB |
| `general-eye.jpg` | 39.88 kB | 32.60 kB | 32.60 kB | 48.29 kB¹ |
| `low-vision-rehabilitation.jpg` | 53.54 kB | 35.68 kB² | 35.68 kB² | 35.68 kB² |

¹ For very small source images a single WebP is emitted; the browser still picks the smallest supported format. ² Small assets emit a single AVIF/WebP variant.

A mobile service card (~480 px slot) now typically downloads ~32–36 kB instead of the full 213.6 kB JPEG.

**Note:** the LCP hero image is intentionally left on its stable, non-hashed path so the P-01 preload keeps working (hashed responsive variants cannot be preloaded from static HTML).

---

### A-01 (P2) — Accessibility (target ≥95) — **partly fixed (in-code)**

**Change:**
- `src/index.css` — added a global `:focus-visible` outline (WCAG 2.4.7) and a `@media (prefers-reduced-motion: reduce)` block that disables animations/transitions/smooth-scroll.
- `src/components/Hero.tsx` — carousel indicator dots are now real `<button>` elements with `aria-label` and `aria-current` (keyboard/AT operable), replacing non-semantic spans.

**Status:** the items above are implemented; a full contrast / touch-target / heading-order pass and a re-run of the Lighthouse accessibility audit are **owner/CI action** to confirm the ≥95 target. No audit score is claimed here.

---

### S-01 (P0) — Finish auth migration (remove JS-readable token) — **fixed (in-repo, backend deploy = owner action)**

**Problem:** a legacy JS-readable `nova_auth_token` (sessionStorage Bearer fallback) still existed.

**Change:**
- `src/lib/api.ts` — removed the `nova_auth_token` attach in the request interceptor and deleted `establishSession()`; `login`/`register`/`loginWithGoogle` no longer store a token; `logout` no longer removes one. The interceptor now only attaches the **CSRF** header (`X-CSRF-Token` from the `nova_csrf` cookie) for state-changing methods, with `withCredentials: true`.
- `src/hooks/AuthProvider.tsx` — no longer reads/writes `nova_auth_token`; the `storage` event listener for the token was removed; on 401 the user state is simply cleared.

The session is now carried **solely** by the HttpOnly cookie. **Owner action:** deploy the matching backend (HttpOnly/Secure/SameSite cookie issuance + CSRF verification + server-side revocation) — that part lives outside this repository's front end.

---

### S-02 (P1) — CSP / HSTS hardening, remove `X-Powered-By` — **owner action**

`public/.htaccess` already carries the staged CSP **Report-Only**, HSTS `max-age=300`, and `Header unset X-Powered-By`/`Server`. These are correct as the next step, but **enforcing** CSP, raising the HSTS `max-age`, and removing `X-Powered-By` are **deployment/host actions that require the owner** to deploy the `.htaccess` and verify response headers. **Not claimed as fixed.**

---

### S-03 (P1) — Privacy / dependency / SEO verification — **fixed (in-repo)**

- **Privacy policy reachable (new).** Created `src/pages/Privacy.tsx`, routed at `/privacy` in `src/App.tsx`, and linked from:
  - the **footer** (Quick Links + bottom bar) — `src/components/Footer.tsx`;
  - the **registration flow** before account creation — `src/pages/Signup.tsx`;
  - the **contact form** consent text — `src/pages/Contact.tsx`.
  Added `https://novaeyecareservice.com/privacy` to `public/sitemap.xml`.
- **SheetJS.** `package.json` pins `xlsx@0.20.3`; the vulnerable `0.18.5` is absent (consistent with the prior report).
- **Canonical host / SEO.** Added `<link rel="canonical">`, `og:url` and `og:site_name` to `index.html`.

**Remaining S-03 items** (backend authorization verification, actual canonical-host redirect) are **owner action** to confirm against the deployed environment.

---

### P-06 (P2) — Latency / network chains / modern HTTP — **owner action**

TTFB (median 2.92 s), HTTP/2-3 negotiation and the network dependency chain are **infrastructure/host** concerns (Render + Plesk). Nothing in this repository can change them; **owner action**.

---

## 3. Files changed

**New:** `src/components/MapEmbed.tsx`, `src/components/ResponsiveImage.tsx`, `src/lib/responsive-images.ts`, `src/pages/Privacy.tsx`

**Modified:** `index.html`, `admin.html`, `src/index.css`, `src/components/Hero.tsx`, `src/components/Footer.tsx`, `src/components/Layout.tsx`, `src/pages/Index.tsx`, `src/pages/Services.tsx`, `src/pages/Contact.tsx`, `src/pages/Signup.tsx`, `src/App.tsx`, `src/lib/api.ts`, `src/hooks/AuthProvider.tsx`, `public/.htaccess`, `public/sitemap.xml`, `vite.config.ts`, `src/vite-env.d.ts`, `package.json`

---

## 4. What is verified vs. what needs the owner

| Item | In-repo change | Verified locally | Needs owner (deploy/verify) |
|---|---|---|---|
| P-01 | ✔ | build OK | Lighthouse mobile re-test |
| P-02 | ✔ | build OK | confirm no Maps on first load |
| P-03 | ✔ | build OK | confirm font not render-blocking |
| P-04 | ✔ | `ChatWidget` code-split ✔ | deploy `.htaccess`; check `content-encoding`/`vary` |
| P-05 | ✔ | AVIF/WebP emitted ✔ | confirm sizes served |
| A-01 | partial | — | full a11y audit vs ≥95 |
| S-01 | ✔ (front end) | build + tests ✔ | deploy backend cookie/CSRF changes |
| S-02 | staged only | — | enforce CSP / raise HSTS / verify headers |
| S-03 | ✔ (privacy, sitemap, canonical, xlsx) | ✔ | backend authz + canonical-host redirect |
| P-06 | — | — | TTFB / HTTP version (infra) |

No issue is marked **resolved** until it is validated on the deployed build.
