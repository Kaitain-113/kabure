# AGENTS.md

Lasting guidelines for **Kaburé** (skoob exporter) — a browser extension that exports a logged-in user's **Skoob** shelves into a **Maratona** app-compatible CSV.

## 1. Tech Stack & Tooling
- **Language:** TypeScript (strict mode).
- **Build & Bundler:** **Vite** (outputs Manifest V3 extension bundle to `dist/`).
- **UI:** Vanilla HTML/TypeScript + **Pico.css** (classless styling; no React or heavy UI frameworks).
- **Code Style:** **Standard** (`standard.js` conventions: no semicolons, 2-space indentation, single quotes).
- **Testing:** **Jest** for unit tests (especially parsing, ISBN/ASIN sanitization, and CSV generation).
- **Target:** Chrome Extension (**Manifest V3**).

## 2. Project Structure
- `src/extension/`: Manifest V3 (`manifest.json`), popup UI (`popup.html`, `popup.ts`), injected scripts, and browser API integration (`chrome.tabs`, `chrome.scripting`).
- `src/api/`: Skoob API client (`prd-api.skoob.com.br`) and pagination helpers.
- `src/parser/`: Pure functions to extract `userId` from URL and parse `ISBN-10`/ASIN and `ISBN-13` from Skoob book page HTML (no browser API dependencies where possible).
- `src/export/`: Normalization, date formatting, and 24-column CSV serialization matching the Maratona app import format.
- `tests/`: Jest unit tests with HTML fixtures for Skoob book pages and CSV snapshots.
- `openspec/` (or `docs/`): Specifications, proposals, and design docs.

## 3. Core Architecture & Rules
- **Decoupled logic:** HTML/DOM parsing and CSV serialization must live in pure functions separated from `fetch()` calls, `chrome.*` APIs, and UI updates so they remain trivial to test with Jest.
- **API-first shelf fetching:** Use the authenticated Skoob bookshelf API (`GET https://prd-api.skoob.com.br/api/v1/bookshelf`) with the active session's `tokenClient` cookie sent as `Authorization: Bearer <token>`, rather than scraping shelf DOM grids.
- **Dynamic user resolution:** Extract `userId` dynamically from the active Skoob tab URL (`/\/user\/([^/]+)/`).
- **Background ISBN/ASIN lookup:** Fetch individual book pages (`https://www.skoob.com.br/pt/book/${editionId}`) in the background using `fetch()` + `DOMParser`. Extract identifiers in order:
  1. `<span>` elements (`ISBN-13:` and `ISBN-10:`).
  2. `<script type="application/ld+json">` fallback.
  3. Raw HTML regex fallback.
- **Rate limiting & resilience:** Fetch book pages in batches of at most 10 concurrent requests, with a `400ms` delay between batches. A failure while fetching or parsing one book must be logged and skipped without aborting the entire export.
- **Deterministic normalization:**
  - Preserve alphanumeric characters in `ISBN-10` (some eBooks on Skoob expose Amazon ASINs like `B09LFWPF7W` under `ISBN-10:`).
  - Keep `ISBN-10` (or ASIN) in the `ISBN` column and `ISBN-13` in the `ISBN13` column.
  - Format reading dates as `YYYY/MM/DD` and map statuses to the Goodreads/Maratona schema (`read`, `currently-reading`, `to-read`).
  - Output all 24 standard CSV columns, populating non-empty values and properly escaping commas, quotes, and line breaks.
- **Progress & UX:** Keep the popup minimal—show real-time progress (e.g., `12 / 53`), cancellation support (`AbortController`), skipped/error summary, and final CSV download.

## 4. Security & Privacy
- **100% client-side:** All requests run inside the user's browser using their existing Skoob session.
- **Never** collect, store, log, or transmit user passwords, session cookies, tokens, or library data to any external server.

## 5. Development Conventions
- Write Jest tests for parser edge cases (`ISBN-13`, `ISBN-10`, alphanumeric ASIN, missing ISBN, malformed HTML) and CSV escaping.
- Keep `npx standard` (or lint check) and `npm test` passing before finalizing changes.
- Work in small vertical slices (e.g., pure parser + tests -> CSV serializer + tests -> API client -> Vite build & popup UI).
- Do not track one-off tasks or backlog items in this file; keep only structural rules.