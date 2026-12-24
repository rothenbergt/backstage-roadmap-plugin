---
'@rothenbergt/backstage-plugin-roadmap': patch
---

Removed the unused `@backstage/theme` and `date-fns` dependencies. Added `react-dom` as a peer dependency, which every Backstage app already provides. The plugin now also shares its `package.json` info with the app, as Backstage asks of published plugins.
