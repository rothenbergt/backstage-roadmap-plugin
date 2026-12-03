---
'@rothenbergt/backstage-plugin-roadmap': major
---

**BREAKING**: The roadmap frontend now uses Backstage UI (`@backstage/ui`) instead of Material UI v4 for the board, feature cards, details panel, dialogs, comments, mention field and the home page widget.

What you need:

- The Backstage UI stylesheet loaded in your app. Apps created from a recent template already have `import '@backstage/ui/css/styles.css';` in `packages/app/src/index.tsx`. Add it if yours does not.

The plugin follows your app's Backstage UI theme, in light and dark mode. If you customized your Material UI theme and want the same look here, see [customizing the look and feel](https://backstage.io/docs/conf/user-interface) in the Backstage docs.

The page header and the search result list item still use the Backstage core components, so they match the rest of your app as before.
