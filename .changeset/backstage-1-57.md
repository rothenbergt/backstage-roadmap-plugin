---
'@rothenbergt/backstage-plugin-roadmap': major
'@rothenbergt/backstage-plugin-roadmap-backend': major
'@rothenbergt/backstage-plugin-search-backend-module-roadmap': minor
'@rothenbergt/backstage-plugin-roadmap-common': minor
---

**BREAKING**: Upgraded to Backstage 1.57.4. This raises the minimum supported versions, so upgrade your Backstage app before taking this release.

What you need:

- Backstage 1.57 or newer. The frontend plugin is built on `@backstage/frontend-plugin-api` 1.0 and will not load in older apps.
- Node.js 24 or 26 (`^24.15.0 || ^26.13.0`). Node 18, 20 and 22 are no longer supported.
- `react-router-dom` `^6.30.6` in the app, which is what Backstage 1.57 apps already use.
- TypeScript 5.9 or newer if you type check against these packages.

Still on Backstage 1.55? Stay on the previous line, which was built and tested on Backstage 1.55.3: `@rothenbergt/backstage-plugin-roadmap@^2.6.0`, `@rothenbergt/backstage-plugin-roadmap-backend@^1.3.0`, `@rothenbergt/backstage-plugin-roadmap-common@~1.2.0` and `@rothenbergt/backstage-plugin-search-backend-module-roadmap@~0.2.3`.

The roadmap page now declares its React Router v6 page router through `@backstage/frontend-adapter-react-router-v6`, as recommended for Backstage 1.57. The `/roadmap?feature=<id>` deep link works as before. There are no changes to the plugin's own API, config or database schema.

The frontend plugin now sets a title and icon, so a Roadmap item shows up in the sidebar of new frontend system apps without extra setup. To rename it, set `title` in the `page:roadmap` extension config. That label is separate from `roadmap.page.title`. See "Sidebar entry" in the README.

`@rothenbergt/backstage-plugin-roadmap-common` has no code changes and only picks up a newer `@backstage/plugin-permission-common` range.
