---
'@rothenbergt/backstage-plugin-roadmap': patch
---

Removed the unused `@backstage/theme` and `date-fns` dependencies. Added `react-dom` (`^18.0.0`) as a peer dependency next to `react`, and `@types/react` as an optional peer. Backstage apps already provide both. The plugin now also shares its `package.json` info with the app, as Backstage asks of published plugins.
