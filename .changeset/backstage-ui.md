---
'@rothenbergt/backstage-plugin-roadmap': major
---

**BREAKING**: The roadmap frontend now uses Backstage UI (`@backstage/ui`) instead of Material UI v4 for the board, feature cards, details panel, dialogs, comments, mention field and the home page widget.

What you need:

- The Backstage UI stylesheet loaded in your app. Apps created from a recent template already have `import '@backstage/ui/css/styles.css';` in `packages/app/src/index.tsx`. Add it if yours does not.

The plugin follows your app's Backstage UI theme, in light and dark mode. If you customized your Material UI theme and want the same look here, see [customizing the look and feel](https://backstage.io/docs/conf/user-interface) in the Backstage docs.

The roadmap page now uses the standard Backstage page header, like the catalog and other core plugins. The purple banner is gone. `roadmap.page.title` still sets the page title, and `roadmap.page.subtitle` shows as a line of text under it.

The search result list item still uses the Backstage core components for its layout. The status badge inside it now uses Backstage UI and follows your Backstage UI theme.
