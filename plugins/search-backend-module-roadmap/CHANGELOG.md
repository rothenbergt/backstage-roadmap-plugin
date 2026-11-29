# @rothenbergt/backstage-plugin-search-backend-module-roadmap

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
