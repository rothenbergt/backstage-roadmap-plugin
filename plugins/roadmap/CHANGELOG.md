# @rothenbergt/backstage-plugin-roadmap

## 3.1.0

### Minor Changes

- daa5c40: Upgraded to Backstage 1.58.0. Upgrade your Backstage app to 1.58 before taking this release. There are no changes to the plugin's API, config or database schema.

  Still on Backstage 1.57? Stay on the previous line: `@rothenbergt/backstage-plugin-roadmap@~3.0.0`, `@rothenbergt/backstage-plugin-roadmap-backend@~2.0.0`, `@rothenbergt/backstage-plugin-roadmap-common@~1.3.0` and `@rothenbergt/backstage-plugin-search-backend-module-roadmap@~0.3.0`.

  The backend, common and search packages now declare the Node.js versions they support in `engines` (`^24.15.0 || >=26.13.0`). The requirement is the same as before. The Backstage CLI now adds the field when a package is published.

  All packages now carry `repository` metadata, so npm links back to the source.

### Patch Changes

- caede52: Fixes from a round of live testing.

  - The keyboard keeps working after an admin changes a feature's status
  - The board, the details drawer and the home page widget stay on screen when a refresh in the background fails, and they catch up when you come back from another page
  - A double click on Post Comment posts one comment
  - Pasting more than fits into a comment keeps the part that fits
  - The Status control shows the right value for a feature in a hidden column
  - Moving the caret back into a finished mention no longer opens the suggestions
  - Deleting a feature no longer reports an error about loading it
  - On touch screens, tapping the edge of a card no longer moves it
  - Tables, lists and code blocks in descriptions and comments no longer leave big gaps or run off the side
  - The drawer fits on phone screens and long words wrap on the search page
  - Descriptions are limited to 5,000 characters
  - Comments made in the same second are listed newest first

- daa5c40: Removed the unused `@backstage/theme` and `date-fns` dependencies. Added `react-dom` (`^18.0.0`) as a peer dependency next to `react`, and `@types/react` as an optional peer. Backstage apps already provide both. The plugin now also shares its `package.json` info with the app, as Backstage asks of published plugins.
- Updated dependencies [daa5c40]
  - @rothenbergt/backstage-plugin-roadmap-common@1.4.0

## 3.0.0

### Major Changes

- 86967fc: **BREAKING**: Upgraded to Backstage 1.57.4. This raises the minimum supported versions, so upgrade your Backstage app before taking this release.

  What you need:

  - Backstage 1.57 or newer. The frontend plugin is built on `@backstage/frontend-plugin-api` 1.0 and will not load in older apps.
  - Node.js 24 or 26 (`^24.15.0 || ^26.13.0`). Node 18, 20 and 22 are no longer supported.
  - `react-router-dom` `^6.30.6` in the app, which is what Backstage 1.57 apps already use.
  - TypeScript 5.9 or newer if you type check against these packages.

  Still on Backstage 1.55? Stay on the previous line, which was built and tested on Backstage 1.55.3: `@rothenbergt/backstage-plugin-roadmap@^2.6.0`, `@rothenbergt/backstage-plugin-roadmap-backend@^1.3.0`, `@rothenbergt/backstage-plugin-roadmap-common@~1.2.0` and `@rothenbergt/backstage-plugin-search-backend-module-roadmap@~0.2.3`.

  The roadmap page now declares its React Router v6 page router through `@backstage/frontend-adapter-react-router-v6`, as recommended for Backstage 1.57. The `/roadmap?feature=<id>` deep link works as before. There are no changes to the plugin's own API, config or database schema.

  The frontend plugin now sets a title and icon, so a Roadmap item shows up in the sidebar of new frontend system apps without extra setup. To rename it, set `title` in the `page:roadmap` extension config. That label is separate from `roadmap.page.title`. See "Sidebar entry" in the README.

  `@rothenbergt/backstage-plugin-roadmap-common` has no code changes and only picks up a newer `@backstage/plugin-permission-common` range.

- 86967fc: **BREAKING**: The roadmap frontend now uses Backstage UI (`@backstage/ui`) instead of Material UI v4 for the board, feature cards, details panel, dialogs, comments, mention field and the home page widget.

  What you need:

  - The Backstage UI stylesheet loaded in your app. Apps created from a recent template already have `import '@backstage/ui/css/styles.css';` in `packages/app/src/index.tsx`. Add it if yours does not.

  The plugin follows your app's Backstage UI theme, in light and dark mode. If you customized your Material UI theme and want the same look here, see [customizing the look and feel](https://backstage.io/docs/conf/user-interface) in the Backstage docs.

  The roadmap page now uses the standard Backstage page header, like the catalog and other core plugins. The purple banner is gone. `roadmap.page.title` still sets the page title, and `roadmap.page.subtitle` shows as a line of text under it.

  The search result list item still uses the Backstage core components for its layout. The status badge inside it now uses Backstage UI and follows your Backstage UI theme.

### Patch Changes

- Updated dependencies [86967fc]
  - @rothenbergt/backstage-plugin-roadmap-common@1.3.0

## 2.6.0

### Minor Changes

- 5475109: Added a roadmap widget for the Backstage home page. It lists roadmap features with their vote count and status, lets people vote in place, links each feature to its details, and links to the full roadmap. With `@backstage/plugin-home` installed it shows up in the home page's "Add widget" dialog as "Roadmap" (extension `home-page-widget:roadmap/features`, widget name `HomePageRoadmapFeatures`). Each user can choose which statuses to show, whether to sort by most voted or newest, and how many features to list from the home page's widget settings.

## 2.5.0

### Minor Changes

- 3db2a9c: Mention users in comments and feature descriptions. Typing `@` suggests users from the catalog, mentions link to the user's catalog page, and mentioned users get a notification on the new `mentions` topic.

  Notifications that name a user now show their display name from the catalog, not their username.

  Repeat notifications for the same feature (comments, status changes, mentions) now replace the earlier one instead of piling up.

### Patch Changes

- Updated dependencies [3db2a9c]
  - @rothenbergt/backstage-plugin-roadmap-common@1.2.0

## 2.4.1

### Patch Changes

- 53739a7: Upgraded Backstage dependencies from the 1.52.1 release line to 1.55.3. No plugin API changes; the new frontend system extensions (`PageBlueprint`, `ApiBlueprint`, `SearchResultListItemBlueprint`) and the backend `config.d.ts` schemas were checked against the 1.53–1.55 breaking changes, including the stricter config loader and `@backstage/plugin-catalog-backend` 4.0.
- Updated dependencies [53739a7]
  - @rothenbergt/backstage-plugin-roadmap-common@1.1.1

## 2.4.0

### Minor Changes

- 0c48618: The roadmap page header is now configurable. Optional `roadmap.page.title` and `roadmap.page.subtitle` in `app-config.yaml` replace the default "Public Roadmap" and "Shape the Future with Us" text, so the board can be repurposed under a different name. The backend serves both through `GET /features/board-config`, and the frontend falls back to the defaults when talking to a backend that does not send them yet. To use a custom header, upgrade the backend and frontend plugins together.

### Patch Changes

- Updated dependencies [0c48618]
  - @rothenbergt/backstage-plugin-roadmap-common@1.1.0

## 2.3.0

### Minor Changes

- 0d8b0ec: The suggest dialog now surfaces similar existing suggestions while you type a title, so people can vote for an existing request instead of filing a duplicate. Matches show up as compact rows with a vote button and status, and clicking one expands its description in place. Drafts also survive accidental dismissals now, with only an explicit cancel or a successful submit clearing the form.

## 2.2.0

### Minor Changes

- 51d3933: Roadmap search results now render with a status chip, vote count, and author instead of the bare default list item. Apps on the new frontend system pick this up automatically; legacy apps can add the exported RoadmapSearchResultListItem to their search page.

### Patch Changes

- 51d3933: Fixes from a code review pass, headlined by making the default install work out of the box:

  - Any authenticated user can now suggest features when the permission framework is disabled, matching the documented behavior. Previously only users in `roadmap.adminUsers` could create features, so a fresh install rejected everyone else with 403.
  - Boards without the signals plugin now catch up on other users' changes via window-focus refetching plus a 5 minute polling fallback, instead of staying stale indefinitely.
  - Vote optimistic updates now target the board's actual query cache, so votes update instantly again, and the vote button is disabled while a toggle is in flight to prevent double-click races.
  - Reordering now updates the board optimistically, rolls back on failure, and shows an error toast instead of failing silently. The backend also re-positions features the client couldn't see (retention-hidden items) after the submitted ones, so partial reorders no longer collide.
  - Moving a feature to another column now places it at the end of the destination column instead of keeping a position from the old column.
  - New comments now appear at the top of the list immediately, matching the newest-first order the backend returns.
  - API error toasts show the actual error message instead of a serialized JSON envelope.
  - GitLab: features suggested through the plugin are now attributed to the real Backstage user via a hidden tag in the issue description, instead of the API token owner. New vote and comment markers store the full entity ref (namespaces are no longer collapsed), and legacy username-only markers are still read and cleaned up.
  - GitLab: unvoting removes all of a user's vote markers, so duplicates from concurrent toggles no longer leave a stuck vote.
  - GitLab: status changes report the marker-based vote count instead of falling back to GitLab's native upvotes (which briefly showed 0 in the UI).
  - GitLab: toggling a vote invalidates the vote cache instead of caching its own snapshot, so concurrent votes can no longer serve a stale count for the cache TTL.
  - Vote batch endpoints deduplicate ids and reject more than 250 ids per request; the frontend client chunks larger boards automatically.
  - Feature edit and comment payloads are validated for string types, returning 400 instead of crashing with 500 on malformed JSON.
  - Error codes now say what actually happened: GitLab outages and misconfiguration surface as 503 (was 403/409), operations the GitLab datasource doesn't support return 501 (was 403), and unexpected database failures return 500 (was 409).

## 2.1.0

### Minor Changes

- f4a5ed5: Roadmap search results now render with a status chip, vote count, and author instead of the bare default list item. Apps on the new frontend system pick this up automatically; legacy apps can add the exported RoadmapSearchResultListItem to their search page.

### Patch Changes

- dcdc69b: Form fields (suggest dialog, comment box, edit drawer) now have ids so their labels are properly associated for screen readers and testing tools.

## 2.0.0

### Major Changes

- f4738bd: Live boards, an events integration seam, and a cleaned-up API contract.

  **Breaking: consistent camelCase API types with ISO 8601 timestamps.**

  - `Feature.created_at` / `updated_at` / `board_position` are now `createdAt` / `updatedAt` / `boardPosition`; `Comment.created_at` / `updated_at` are now `createdAt` / `updatedAt`. This applies to both the TypeScript types and the REST API responses.
  - Timestamps are always ISO 8601 UTC (e.g. `2026-07-04T12:00:00.000Z`) regardless of datasource. Previously the format depended on the database driver (sqlite returned `YYYY-MM-DD HH:MM:SS`) and the GitLab datasource even converted its ISO timestamps down to that format to match.
  - No database migration needed: table columns are unchanged; only the mapping layer at the API boundary is new.

  New in this release:

  - The backend publishes every roadmap change (create, update, delete, status change, vote, comment) to the Backstage events service on the `roadmap` topic, so other backend modules can subscribe and build automations. Optional: nothing changes if the events service is not installed.
  - The backend broadcasts board changes over Backstage signals, and the board subscribes: open boards update live (new suggestions, vote counts, column moves) without a refresh. Also optional; without signals the board behaves exactly as before.
  - Shared event/signal constants and the `RoadmapSignal` type are exported from the common package.
  - The database layer is refactored into per-table stores (features, comments, votes) with explicit row-to-API mapping, fixing the class of bugs where snake_case rows leaked into camelCase types (comments now always return `featureId`).
  - Store tests run against both sqlite and Postgres (via TestDatabases) and assert the ISO timestamp contract on both engines.
  - Every package now ships a committed `report.api.md` (api-extractor), verified in CI, so public API changes are always explicit. All exports carry release tags.

### Patch Changes

- Updated dependencies [f4738bd]
  - @rothenbergt/backstage-plugin-roadmap-common@1.0.0

## 1.5.0

### Minor Changes

- ddd4137: Add Backstage notifications, global search indexing, and feature deep links.

  - The backend now sends notifications through the Backstage notifications service: feature authors are notified when their suggestion changes status or receives a comment, and `roadmap.adminUsers` (user or group refs) are notified when a new feature is suggested. The acting user is never notified about their own action, and each event uses its own topic (`new-features`, `status-changes`, `comments`) so users can opt out per topic in their Backstage notification settings. Roadmap works unchanged when the notifications backend is not installed.
  - New package `@rothenbergt/backstage-plugin-search-backend-module-roadmap` indexes roadmap features into Backstage search.
  - The board now supports deep links: `/roadmap?feature=<id>` opens the feature details drawer directly, and notification links and search results point there.
  - The backend package now ships a config schema (`config.d.ts`) covering all `roadmap.*` options, with the GitLab token marked as secret.

## 1.4.0

### Minor Changes

- 53c1060: Upgrade to Backstage release 1.52.1 (from 1.48.3), bumping all `@backstage/*` dependencies to their latest compatible versions via `backstage-cli versions:bump`. No consumer-facing API changes from the upgrade itself.

  Alongside the upgrade, the roadmap board UI received a visual refresh:

  - `FeatureCard`: flatter, less "floaty" card styling (subtler hover border/shadow instead of translate + elevation), tighter typography, a relative "created" timestamp footer, and keyboard accessibility (`role="button"`, `tabIndex`, Enter/Space to open).
  - `StatusChip`: adjusted status color tokens for better contrast in dark mode.
  - `RoadmapBoard`: column headers switched from colored icon badges to a small status-color dot, muted/translucent column panel backgrounds, refined count badges, and skeleton loading placeholders (`@material-ui/lab` `Skeleton`) instead of a spinner.
  - `FeatureDetailsDrawer`: header actions (edit/close) moved to compact icon buttons with tooltips, the "Suggested by / Created / Updated" meta block collapsed into a single inline line, and the vote/status/admin controls now live together in a bordered panel with a delete icon button replacing the old "Delete feature" text button.
  - `VoteButton`, `CommentSection`: matching styling tweaks for consistency with the refreshed design.

### Patch Changes

- Updated dependencies [53c1060]
  - @rothenbergt/backstage-plugin-roadmap-common@0.4.1

## 1.3.0

### Minor Changes

- 6f87319: ### Configurable board layout and server-driven filtering

  The roadmap board is no longer hard-coded to four columns. Optional `roadmap.columns` in `app-config.yaml` merges with sensible defaults so each status can have a custom title, visibility, and (for the built-in database datasource) per-column retention based on created or updated time. By default, In Progress still exists in config but stays hidden, so existing four-column boards look familiar until you opt in.

  The backend resolves that layout once and serves it at `GET /features/board-config`, together with capability flags telling the UI which extra actions are allowed for the active datasource. The main feature list (`GET /features`) is filtered server-side using the merged columns: items in hidden columns are dropped from the default response (smaller payloads). With the database datasource, retention windows further trim the default list; `GET /features?includeBeyondRetention=true` returns everything that is still allowed by column visibility (ignored for GitLab). The frontend loads board config via a dedicated hook, renders only visible columns (including In Progress when enabled), and shows a “Show all (including outdated)” switch when retention is configured and the backend allows it.

  ### Column order, lifecycle, and moderation (database datasource)

  A `board_position` column is added on `features` so cards can be ordered within each status. Roadmap admins can reorder items from the board using up/down controls; order is persisted with `PUT /features/reorder`. Admins can also edit title and description (`PUT /features/:id`), delete a feature (`DELETE /features/:id`), and delete comments (`DELETE /comments/:commentId`). Authors get a narrower path: they may edit or delete their own items only while the feature is still Suggested, matching the backend rules. The details drawer and comment list expose these flows with confirmations, alerts, and In Progress in the admin status picker where appropriate.

  ### GitLab datasource stays within its supported surface

  When `roadmap.source` is `gitlab`, the new write routes return 403, capability flags turn off retention toggles, reorder, edit/delete features, and admin comment deletion, and the UI hides those controls, so GitLab-backed deployments keep the behavior they already had (read, create, vote, admin status via labels) without implying unsupported GitLab changes.

  ### Shared types and API client

  `roadmap-common` now carries `board_position` on `Feature`, plus `RoadmapBoardColumnResolved`, `RoadmapUiCapabilities`, and `RoadmapBoardConfigResponse` so backend and frontend agree on the contract. The roadmap plugin API client adds `getBoardConfig`, optional `includeBeyondRetention` on `getFeatures`, the new mutations, and proper 403 / 204 handling.

  ### Bug fixes

  Feature cards on the board render descriptions with Backstage `MarkdownContent`, matching the details drawer. Markdown in the description (for example headings) is no longer shown as plain text with visible markdown characters in the column list.

  ### Housekeeping

  Root `package.json` pins `jwa` for both major lines that the `jws` dependency stacks rely on. Backend integration tests that need `better-sqlite3` skip automatically when the native binary does not match the running Node version, so the rest of the suite still runs locally after Node upgrades.

### Patch Changes

- Updated dependencies [6f87319]
  - @rothenbergt/backstage-plugin-roadmap-common@0.4.0

## 1.2.0

### Minor Changes

- d947269: Added markdown rendering support for feature descriptions and comments

## 1.1.1

### Patch Changes

- 843f233: **Patch (non-breaking):** Fix roadmap feature date display when the API returns ISO 8601 timestamps from PostgreSQL (`pg`). The UI previously appended `Z` unconditionally, which broke ISO strings and showed "Invalid Date". Legacy SQL-style UTC strings (`YYYY-MM-DD HH:MM:SS`) remain supported; public exports and behavior are otherwise unchanged.

## 1.1.0

### Minor Changes

- 6890a7b: Add optional GitLab datasource integration and permission-gated feature creation. The backend now supports
  roadmap.source: gitlab configuration to store roadmap features as GitLab issues. A new roadmapCreatePermission is
  enforced on both the backend route and the frontend create button. The RoadmapDatabase interface has been renamed to
  RoadmapDatasource to reflect the pluggable backend design.

## 1.0.1

### Patch Changes

- 332d130: Fix route ordering bug, input validation, error handling, and type safety improvements

## 1.0.0

### Major Changes

- 565cb1f: Upgrade Backstage from 1.44.1 to 1.48.3 and migrate to the new frontend system

### Patch Changes

- Updated dependencies [565cb1f]
  - @rothenbergt/backstage-plugin-roadmap-common@0.3.0

## 0.2.0

### Minor Changes

- d117fe3: Set up changesets for automated release management and update Backstage dependencies to latest versions

### Patch Changes

- Updated dependencies [d117fe3]
  - @rothenbergt/backstage-plugin-roadmap-common@0.2.0
