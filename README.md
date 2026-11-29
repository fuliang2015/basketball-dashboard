# Basketball Journey — visual upgrade (2.0)

## Current account and update entry (2.7.4)

Open `https://hoops.gridway.com.au/update.html` online and choose **Update and open published records**. Save open notes first. The update checks and activates the latest app worker, verifies its version, and opens sign-in without clearing device storage.

The signed-out dashboard shows device-only records, which may contain an earlier subset of games. Sign in with your provisioned private family/player account for published games and the saved AI-assisted report. **Keep me signed in on this device** is optional and intended for a personal device; without it, a new window/app session may require sign-in again. Signing out removes the app's auth session from both session and local storage while preserving game, photo and reflection data.

A mobile-first, blue-and-white basketball development PWA. Independent and school-inspired, with no official crest or school affiliation.

## What changed
- Responsive Home, Progress, Games and Team screens, original court/basketball SVG artwork and a Play / Reflect / Grow path.
- Local player photo selection, resizing to a maximum 640px dimension, and removal. No player identity is bundled.
- Local PDF/JPEG/PNG/WebP box-score attachments (8 MB each), an original-file viewer, and explicit manual verification before saving a game.
- Per-game points, minutes, steals, turnovers and fouls. Missing numbers display as unknown, not invented ratings.
- Existing goals, challenges, post-game check-ins and the `basketball-journey-v1` storage key are preserved.
- Version 2 private JSON backups include attached originals and the photo. Version 1 backups remain supported.

## Import previous games
Games → Add → choose the original PDF or photo. Open the PDF or view the image, locate the correct player row, and manually enter the date, opponent, team scores and player statistics. Tick the verification checkbox before saving. Minutes use decimal minutes: for example 12:30 is 12.5, not 12.30. Leave unknown statistics blank.

There is **no automatic PDF extraction or OCR**. A file being accepted does not establish that its contents are correct. The previously discussed October 17, 24 and 28, 2026 files and athlete photo were unavailable during implementation; no records or substitute athlete images were invented. Import each original locally when available.

## Privacy and persistence
Game data remains in localStorage; photos and source files remain in IndexedDB (`basketball-journey-media`). Media is not committed, sent to a server, or synced. There are no external fonts, analytics, OCR services or cloud APIs. Photo processing strips the original image file by re-encoding it locally. Source PDFs/photos are retained unchanged and may contain private metadata.

More → Export JSON backup downloads an **unencrypted private file** including personal data and media. Keep it private. Transfer that backup directly to another device and use More → Import JSON. Import merges new game IDs, keeps existing records/photo/settings, and de-duplicates identical check-ins. Conflicting game IDs keep the current device's game. On an unused device, goals and challenges are restored from the backup. A v1 backup has no media. Export before clearing browser storage; the site cannot recover erased local data. The current importer accepts backups up to 100 MB.

Storage belongs to the exact browser and origin: `http://`, `https://`, the GitHub Pages address and a custom domain have separate storage. Export from the old origin before switching. No automatic data migration across these origins is possible. Deleting a saved game also deletes its check-ins and unshared source attachment. Replacing or abandoning an unsaved source may leave an unused local attachment; it is excluded from exports and never uploaded.

## Install / update
Use https://hoops.gridway.com.au/ . On iPhone Safari: Share → Add to Home Screen → Add. On Android Chrome: menu → Install app / Add to Home screen. Visit online once before testing airplane mode. Raster 192px/512px app icons and an Apple touch icon are included.

For an existing installation, first export a backup. Open online, then close all open app/browser tabs for this site and reopen to allow a waiting service worker to activate. Do not clear site data as an update step. Version 2.0 appears under More → About. An actual iOS/Android installation should be checked on the target phone; desktop browser tests do not certify mobile OS installation behavior.

## Deployment
This is a static app; no build or runtime package installation is needed. GitHub Pages serves `main` at `/`, and `CNAME` retains `hoops.gridway.com.au`. Publish app code and generic artwork only. The service worker caches the complete shell, waits for old clients to close, and only removes caches with this application's prefix. Increment its cache name whenever shipping further app changes. GitHub Pages/edge caching may delay visible updates.

## Development and tests
Use a local HTTP server (not file://), e.g. `python -m http.server 4173`. For automated checks, install Node.js and Microsoft Edge, then `npm install` and `npm test`. Tests use an isolated headless Edge profile and synthetic data only. Alternatively change the Playwright channel to your installed test browser. No production user data is accessed.

`tests/smoke.cjs` checks responsive layouts, verified game submission, local PDF attachment and photo, reload persistence, private backup contents, fresh-device media restore, merge/deduplication, invalid backup rejection, v1 data compatibility, goals/check-ins, trends, offline reload and deletion. Screenshots are written to ignored `test-results/`. The PDF test fixture verifies attachment handling only, not rendering or extraction of a real FIBA file.

Browser verification performed with Playwright 1.62.1 and local Microsoft Edge at 390×844 and 1280×900. Native Safari/Android installation and the missing source score sheets require follow-up verification.

## 2.1 reference-layout revision
The homepage now follows the selected player dashboard composition: portrait/profile identity, illustrated goal and challenge cards, points line chart with a 5/10/all-games selector, latest-game stats, team illustration and four primary navigation tabs. Settings and check-in are available in the header. Name/team are entered locally and included in private backups. Generic generated illustrations are decorative, not player photographs. Bootstrap Icons 1.11.3 is bundled locally under its MIT license.

The school crest is not included: its public site refused the asset request. The header currently uses the generic basketball brand. The supplied reference's fictional composure values and automatic-recording labels are replaced by recorded points and honest data-source labels. Native phone chrome is not recreated.

## 2.2 converted JSON import and review
Games now accepts converted schema_version 1.0 JSON with games, players, team_totals and validation_issues. Choose team/player, preview, acknowledge review notes, then import new games. PDF/photo re-upload is optional. Data stays in the browser; no dataset is bundled in this repository.

The importer preserves selected player source rows, team totals, original mm:ss time, conversion notes, file hash and issue rows. Time converts by seconds/60. It checks quarter totals, selected-player shooting points and basic player/team sums. Rebound/turnover/efficiency aggregation discrepancies are marked as context, not automatically corrected or certified. Other discrepancies require review; conversion date/minutes notes are shown for the relevant opponent. Full notes remain available per game. All imported records remain transcribed/unverified until originals are independently checked. Summary warnings appear in Games, Latest Game and Progress.

Duplicate import is skipped. Conflicting values for an existing game ID or matching date/opponent are shown and never overwritten. New games merge while preserving profile, media, check-ins and existing games. Exported private backups retain provenance/review flags. Tests use synthetic fixtures only and cover minutes, review classification, original-value preservation, duplicate/conflict handling, malformed input and browser import/reload behavior.

## 2.3 English labels, playing time and contribution summaries
All app-authored import/review labels are English. User-entered text and source notes remain unchanged. Playing time is rendered as mm:ss by rounding recorded decimal minutes to the nearest second; raw values, original source times and provenance are not rewritten.

Latest Game and each Team & Me card now have a per-game factual contribution summary, team-share context where a valid denominator exists, and a next-focus note drawn from that game's turnovers/personal fouls. Titles describe drawing fouls, creating for teammates, scoring, defensive activity or rebounding based on the available statistics. These are descriptive local rules, not MVP rankings, player ratings or assertions about unobserved possessions. Source-review caveats remain visible. The Home team card also reflects the latest recorded game instead of a fixed slogan.

Regression coverage includes mm:ss formatting and rounding, unknown values, distinct game summaries, guarded team percentages, unchanged source statistics, English UI, summary rendering and existing storage/import behavior. No migration or re-import is required.

## 2.4 game details and manageable team history
Latest Game → View now opens that recorded game's detail screen rather than the import form. Details include the selected player's contribution, review prompts with optional ball-security/foul-discipline practice suggestions, quarter scores, team totals and locally imported box-score rows for both teams. The selected player is highlighted; missing totals/rows remain unavailable.

Team & Me defaults to the latest game expanded, uses native collapsible cards, and provides newest/oldest date sorting, inclusive From/To filters, reset and Collapse all. Six matching games are shown per batch with an explicit Show next 6 action. View/filters do not modify data. Shared summary limitations and definitions live in one accessible explanation dialog (Close or Escape), rather than repeated per contribution card. Review prompts describe past turnovers/fouls, not targets or a diagnosis of their causes. Practice suggestions are general prompts for video review and coach discussion.

Earlier imports retained only the selected player. To add missing team rows, re-import the same converted JSON through Games and preview: unchanged records can receive a team-detail update. Existing player statistics, IDs, review flags, source provenance, profile, media and check-ins are kept. Changed player/source rows or already-saved roster/totals remain conflicts and are not overwritten. New imports retain same-game rows and team totals for both teams locally; private JSON backups include this information. No real roster is bundled or uploaded to GitHub.

Synthetic browser/unit checks cover direct navigation/back, missing-roster explanation, roster tables, metadata enrichment without duplicates or statistic replacement, date sort/filter/reset, collapse, six-game batches, mobile overflow containment, tips and dialog keyboard behavior, plus earlier import/storage/offline checks.

## 2.5 mobile development report and private handoff
Home adds a concise My development summary with a Player report link and a link to the single existing challenge. Team Performance now uses team scores/rebounds/free throws. Game detail navigation keeps the originating tab highlighted. Team history retains newest/oldest sorting and collapse controls without date-range inputs.

Games prioritises a compact game list. JSON import is inside a collapsed panel; completed imports close it. Empty coach/role fields and technical source logs are omitted from cards. Human-readable data notes consolidate date/foul/timing issues. Full original provenance remains in private backup exports under Settings → Advanced data & backup. Source attachments remain available.

Progress → Player report offers All/Recent 3/Recent 5 scopes with consistent overview, factual strengths/priorities, shooting makes/attempts, points/turnovers chart and the shared current challenge. Missing shooting data is explicitly unavailable. The data-update timestamp tracks changes in saved games, not page opens or scope changes. Explicit snapshots retain their report data/challenge; changed current data is indicated. Snapshots and reflections are included in private backups.

No database or account is required for local mobile use. Transfer a private JSON backup to the phone, import through Settings → Restore a backup → Import JSON, then open online once before using offline. On a fresh device the backup restores profile/photo/records. Existing profile/data are kept when merging. Feedback is device-local and can be transferred manually by exporting/importing backups. There is no automatic cross-device feedback sync. Do not publish private backups, real rosters or photos to this repository.


### 2.5.1 — First impression before statistics
New games prompt for Great / Good / Mixed / Tough before stats are visible, with no default answer and an optional note. Save or Skip opens that game. Only the latest game in a batch is prompted, once. Existing check-ins are kept. Editing statistics does not prompt again. Game details allow adding or editing a feeling. Each feeling retains the challenge at first save. Feelings are subjective, not performance ratings.

Feelings and prompt history are local and included in private backups; merge preserves existing feelings. No cloud sync. Close all site app/browser windows and reopen to update; never clear site data. `npm test` covers persistence, offline use, storage failure, backup restore and existing regressions. Set QA_DIR for new-flow screenshot output.

### 2.5.2 — Reviews respond to new games
Home and report now describe the latest selected game, with a dated practice question. Reports compare latest and previous counts, playing time and per-10-minute rates where known. Comparisons do not assert lasting improvement or explain causes. The shooting-review trigger (at least five attempts and under 30% FG in the latest game) is a transparent review heuristic, not a skill rating; otherwise review available turnovers/fouls or request context. Missing fields are not zeros. User challenges and old snapshots remain unchanged.

## Account connection: 2.6.0
- Settings now provides email/password sign-in, server-verified parent/player membership and sign-out.
- Uses the vendored Supabase JS SDK 2.118.0; its license is in vendor/supabase-LICENSE.txt.
- Sessions use a separate sessionStorage key, survive a tab reload, and are not included in local backups. Closing the tab/app may require signing in again.
- No self-registration UI. Provision Auth accounts privately, then assign family memberships server-side. Never assign a role from browser input or user metadata.
- **Not connected yet:** game publication/sync, cloud reflections and AI reports. Dashboard records remain device-local even while signed in.
- Auth UI tests mock network responses and cover both roles, denied sign-in, no membership, reload and sign-out. Real-account acceptance remains pending account provisioning.
- Browser plugin not available for automated local tests; existing Playwright / Edge workflow used at 390x844 and 1280x900.


## Published cloud journey: 2.7.0 (2 November 2026)

Delivered:
- Signed-in Home / Progress / Games / Team read published private records. Parent accounts select a linked player; player accounts see their own published games and report through existing database RLS.
- Latest version per player/source game wins; earlier versions remain in the database.
- Game details include quarter scores, both team totals, complete roster statistics and collapsed source notes.
- A saved AI-assisted review is displayed only when its game-version list exactly matches current published games. New/corrected games make an older report unavailable until a new review is published.
- Cloud records are held in memory, never merged into the legacy local-storage key, exported with local backups, or cached by the service worker. Sign-out and account changes clear cloud screens. Photos and existing local records remain untouched.
- No OpenAI API, automatic generation or open chat. The report is prepared locally and published to Supabase. No feelings were supplied for the initial review; local reflections are not silently uploaded.
- No additional player accounts were created. Each future player requires explicit account/member mapping and publication of that player's games/report. Roster availability does not grant account access or expose private reflections.

Local publication workflow:
1. Keep original converted JSON and a locally authored report outside this public repository.
2. Prepare a private identity JSON with family_id, player_id, created_by (parent), team, player and a new integer version.
3. Run tools/build-cloud-publication.cjs with identity JSON, report JSON, output SQL and one or more converted datasets as positional arguments.
4. Review facts against source rows. Execute the private SQL through an authorized database admin connection. It writes new versions and a saved report atomically, rejects conflicting existing revisions, and skips exact duplicates.
5. Verify the intended user's database access. The app reads updates on login, Refresh or returning to a visible tab after one minute.

Validation:
- Complete existing regression suite plus tests/cloud.cjs passed in Edge.
- Cloud test: latest-version deduplication, report freshness, team drill-down, failed reads, sign-out/account switching, local-data preservation; 390x844 and 1280x900.
- Live database role check confirmed the intended player can read the newly published games, roster rows and saved report.
- Browser plugin unavailable for local automated QA; existing Playwright/Edge workflow used.
- Real mobile login after deployment still requires the account holder; no passwords were read or stored in source.

Limits:
- Initial shared data is published on behalf of the configured player. Other players' source rows are retained in each match roster, but their separate account mappings and personal reports are not provisioned automatically.
- Feelings remain device-local in this release. To include them in the next locally prepared review, share/export them deliberately; there is no automatic AI feedback loop.
- Cloud viewing requires a network connection. Sign out to return to the legacy device-local dashboard.
