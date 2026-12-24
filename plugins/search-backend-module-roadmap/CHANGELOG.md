# @rothenbergt/backstage-plugin-search-backend-module-roadmap

## 0.4.0

### Minor Changes

- daa5c40: Upgraded to Backstage 1.58.0. Upgrade your Backstage app to 1.58 before taking this release. There are no changes to the plugin's API, config or database schema.

  Still on Backstage 1.57? Stay on the previous line: `@rothenbergt/backstage-plugin-roadmap@~3.0.0`, `@rothenbergt/backstage-plugin-roadmap-backend@~2.0.0`, `@rothenbergt/backstage-plugin-roadmap-common@~1.3.0` and `@rothenbergt/backstage-plugin-search-backend-module-roadmap@~0.3.0`.

  The backend, common and search packages now declare the Node.js versions they support in `engines` (`^24.15.0 || >=26.13.0`). The requirement is the same as before. The Backstage CLI now adds the field when a package is published.

  All packages now carry `repository` metadata, so npm links back to the source.

### Patch Changes

- Updated dependencies [daa5c40]
  - @rothenbergt/backstage-plugin-roadmap-common@1.4.0

## 0.3.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [86967fc]
  - @rothenbergt/backstage-plugin-roadmap-common@1.3.0

## 0.2.3

### Patch Changes

- 3db2a9c: Mention users in comments and feature descriptions. Typing `@` suggests users from the catalog, mentions link to the user's catalog page, and mentioned users get a notification on the new `mentions` topic.

  Notifications that name a user now show their display name from the catalog, not their username.

  Repeat notifications for the same feature (comments, status changes, mentions) now replace the earlier one instead of piling up.

- Updated dependencies [3db2a9c]
  - @rothenbergt/backstage-plugin-roadmap-common@1.2.0

## 0.2.2

### Patch Changes

- 53739a7: Upgraded Backstage dependencies from the 1.52.1 release line to 1.55.3. No plugin API changes; the new frontend system extensions (`PageBlueprint`, `ApiBlueprint`, `SearchResultListItemBlueprint`) and the backend `config.d.ts` schemas were checked against the 1.53–1.55 breaking changes, including the stricter config loader and `@backstage/plugin-catalog-backend` 4.0.
- Updated dependencies [53739a7]
  - @rothenbergt/backstage-plugin-roadmap-common@1.1.1

## 0.2.1

### Patch Changes

- Updated dependencies [f4738bd]
  - @rothenbergt/backstage-plugin-roadmap-common@1.0.0

## 0.2.0

### Minor Changes

- ddd4137: Add Backstage notifications, global search indexing, and feature deep links.

  - The backend now sends notifications through the Backstage notifications service: feature authors are notified when their suggestion changes status or receives a comment, and `roadmap.adminUsers` (user or group refs) are notified when a new feature is suggested. The acting user is never notified about their own action, and each event uses its own topic (`new-features`, `status-changes`, `comments`) so users can opt out per topic in their Backstage notification settings. Roadmap works unchanged when the notifications backend is not installed.
  - New package `@rothenbergt/backstage-plugin-search-backend-module-roadmap` indexes roadmap features into Backstage search.
  - The board now supports deep links: `/roadmap?feature=<id>` opens the feature details drawer directly, and notification links and search results point there.
  - The backend package now ships a config schema (`config.d.ts`) covering all `roadmap.*` options, with the GitLab token marked as secret.
