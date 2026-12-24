---
'@rothenbergt/backstage-plugin-roadmap': minor
'@rothenbergt/backstage-plugin-roadmap-backend': minor
'@rothenbergt/backstage-plugin-roadmap-common': minor
'@rothenbergt/backstage-plugin-search-backend-module-roadmap': minor
---

Upgraded to Backstage 1.58.0. Upgrade your Backstage app to 1.58 before taking this release. There are no changes to the plugin's API, config or database schema.

Still on Backstage 1.57? Stay on the previous line: `@rothenbergt/backstage-plugin-roadmap@~3.0.0`, `@rothenbergt/backstage-plugin-roadmap-backend@~2.0.0`, `@rothenbergt/backstage-plugin-roadmap-common@~1.3.0` and `@rothenbergt/backstage-plugin-search-backend-module-roadmap@~0.3.0`.

The backend, common and search packages now declare the Node.js versions they support in `engines` (`^24.15.0 || >=26.13.0`). The requirement is the same as before. The Backstage CLI now adds the field when a package is published.

All packages now carry `repository` metadata, so npm links back to the source.
