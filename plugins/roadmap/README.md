# @rothenbergt/backstage-plugin-roadmap

The frontend for the [Backstage Roadmap Plugin](https://github.com/rothenbergt/backstage-roadmap-plugin): a public roadmap board inside Backstage where your developers, the customers of your platform, can suggest features, vote on ideas, and comment. Your platform team shares what's coming, and feedback flows in right where everyone already works.

## Features

- Visual roadmap board with configurable columns
- Voting, comments with `@` mentions, and a suggestion form
- Home page widget for `@backstage/plugin-home` with voting and per-user settings for statuses, sort order, and item count
- Deep links: `/roadmap?feature=<id>` opens a feature's details drawer directly
- Live board updates via Backstage signals when installed (votes and status changes appear without a refresh)
- Admin actions (status changes, edits, reordering) gated by the permission framework or a config list

## Installation

```
yarn --cwd packages/app add @rothenbergt/backstage-plugin-roadmap
```

The plugin uses the new Backstage [frontend system](https://backstage.io/docs/frontend-system/) and is discovered automatically. No wiring needed. It adds a Roadmap item to the sidebar, or visit `/roadmap` in your app.

Requires Backstage 1.57 or newer. The UI is built with [Backstage UI](https://ui.backstage.io), so your app needs `import '@backstage/ui/css/styles.css';` in `packages/app/src/index.tsx`, which recent app templates already include.

It talks to [`@rothenbergt/backstage-plugin-roadmap-backend`](https://www.npmjs.com/package/@rothenbergt/backstage-plugin-roadmap-backend), which must be installed in your backend.

### Home page widget

If your app has [`@backstage/plugin-home`](https://www.npmjs.com/package/@backstage/plugin-home) installed, a **Roadmap** widget shows up in the home page's **Add widget** dialog. To add it to the default layout, reference it as `HomePageRoadmapFeatures` in the home page's `defaultConfig`. See [Home page widget](https://github.com/rothenbergt/backstage-roadmap-plugin#home-page-widget-1) in the main README.

## Documentation

Setup, configuration (permissions, board columns, notifications, search, home page widget, GitLab datasource), and screenshots live in the [main README](https://github.com/rothenbergt/backstage-roadmap-plugin#readme).

## Local development

Run `yarn dev` at the repository root for a full dev environment (frontend, backend, catalog, notifications, signals, and search), or `yarn start` in this directory to serve the plugin in isolation using the setup in [/dev](./dev).
