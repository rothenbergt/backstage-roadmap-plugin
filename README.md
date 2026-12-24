# 🗺️ Backstage Roadmap Plugin

[![npm version](https://img.shields.io/npm/v/@rothenbergt/backstage-plugin-roadmap?label=roadmap)](https://www.npmjs.com/package/@rothenbergt/backstage-plugin-roadmap)
[![npm version](https://img.shields.io/npm/v/@rothenbergt/backstage-plugin-roadmap-backend?label=roadmap-backend)](https://www.npmjs.com/package/@rothenbergt/backstage-plugin-roadmap-backend)
[![CI](https://github.com/rothenbergt/backstage-roadmap-plugin/actions/workflows/ci.yml/badge.svg)](https://github.com/rothenbergt/backstage-roadmap-plugin/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)
[![Backstage](https://img.shields.io/badge/Backstage-1.58.0-brightgreen.svg)](https://backstage.io)
[![Node](https://img.shields.io/badge/node-24%20%7C%2026-blue.svg)](https://nodejs.org)

## 🌟 Overview

The Backstage Roadmap Plugin takes roadmaps out of hidden places like Confluence and puts them front and center. Teams can share what’s coming up, while users get to chime in by suggesting features, voting on ideas, and adding comments. It’s all about creating a space where feedback flows easily, and everyone helps shape the future of the platform together.

🚀 **Requirements:** Backstage 1.58 or newer and Node.js 24 (24.15 or newer) or 26 (26.13 or newer).

| Backstage   | Node.js  | roadmap    | roadmap-backend | roadmap-common | search-backend-module-roadmap |
| ----------- | -------- | ---------- | --------------- | -------------- | ----------------------------- |
| 1.58 and up | 24 or 26 | 3.1 and up | 2.1 and up      | 1.4 and up     | 0.4 and up                    |
| 1.57        | 24 or 26 | 3.0.x      | 2.0.x           | 1.3.x          | 0.3.x                         |
| 1.55        | 22 or 24 | 2.6.x      | 1.3.x           | 1.2.x          | 0.2.x                         |

The 1.55 line was built and tested on Backstage 1.55.3. It has not been tested on 1.56.

Not on Backstage 1.58 yet? Install the line that matches your Backstage version. On 1.57, use `yarn --cwd packages/app add @rothenbergt/backstage-plugin-roadmap@~3.0.0` and `yarn --cwd packages/backend add @rothenbergt/backstage-plugin-roadmap-backend@~2.0.0` (plus `@rothenbergt/backstage-plugin-search-backend-module-roadmap@~0.3.0` if you use search). On 1.55, use the same commands with `@^2.6.0`, `@^1.3.0` and `@~0.2.3`. If your `package.json` already has a caret range such as `^3.0.0`, change it to the range above. A caret range moves you to the 1.58 line the next time you upgrade the plugin.

## 📸 Screenshots

### Main Dashboard

![Main Dashboard](./assets/MainDashboard.png)

### Feature Details

Voting, status management, and threaded comments in a details drawer.

![Feature Details Drawer](./assets/FeatureDetailsDrawer.png)

### Suggest New Feature

While you type, the dialog surfaces similar existing suggestions so people can vote for an existing request instead of filing a duplicate.

![Suggestion Drawer](./assets/SuggestionDrawer.png)

### Notifications

Authors are notified when their suggestion changes status or receives a comment, and admins hear about new suggestions. Each event has its own topic, so users can tune or mute them in their standard Backstage notification settings.

![Notifications](./assets/Notifications.png)

![Notification Settings](./assets/NotificationSettings.png)

### Search

With the optional collator module installed, roadmap features show up in Backstage global search with status, vote count, and author.

![Search Results](./assets/SearchResults.png)

### Home Page Widget

A compact roadmap card for the Backstage home page. People can vote right from the card, and everyone can pick which statuses, sort order, and how many features their own card shows.

![Home Page Widget](./assets/HomeWidget.png)

![Home Page Widget Settings](./assets/HomeWidgetSettings.png)

## ✨ Features

- 📊 Visual roadmap board
- 🗳️ Voting system
- 💬 Comment section for each feature
- 🔔 Backstage notifications for status changes, comments, and new suggestions
- 🔍 (Optional) Backstage search integration via a collator module
- 🏠 (Optional) Home page widget with voting and per-user settings
- 🔗 Deep links: `/roadmap?feature=<id>` opens a feature directly
- ⚡ Live board updates via Backstage signals (votes and status changes appear without a refresh)
- 🔌 Events for integrators, with every change published to the Backstage events bus
- 🤖 Actions for AI agents, so they can read the roadmap and suggest features over MCP
- 🔐 Role-based permissions (admin vs. regular user)
- 🆕 Feature suggestion form for users
- 👯 Duplicate detection in the suggest dialog, which surfaces similar existing suggestions while you type
- 🦊 (Optional) GitLab integration that uses GitLab issues as the datasource

## 🛠️ Installation

The UI is built with [Backstage UI](https://ui.backstage.io), so your app needs its stylesheet. Apps created from a recent template already have `import '@backstage/ui/css/styles.css';` in `packages/app/src/index.tsx`. The plugin follows your app's Backstage UI theme. See [customizing the look and feel](https://backstage.io/docs/conf/user-interface) for theming.

1. Install the plugin in your Backstage instance:

   ```
   yarn --cwd packages/backend add @rothenbergt/backstage-plugin-roadmap-backend
   yarn --cwd packages/app add @rothenbergt/backstage-plugin-roadmap
   ```

2. Add the plugin to your `packages/backend/src/index.ts`:

   ```typescript
   // ...
   backend.add(import('@rothenbergt/backstage-plugin-roadmap-backend'));
   ```

3. The frontend plugin uses the new Backstage frontend system and is automatically discovered. No additional wiring is needed in your app. It adds a Roadmap item to the sidebar on its own (see [Sidebar entry](#sidebar-entry)).

That's the whole core install. The shared types package (`@rothenbergt/backstage-plugin-roadmap-common`) comes along automatically as a dependency. Two optional add-ons unlock more:

- **Search** indexes roadmap features into Backstage global search with `@rothenbergt/backstage-plugin-search-backend-module-roadmap` (see [Search](#search) below).
- **Home page widget** shows the roadmap on the Backstage home page once `@backstage/plugin-home` is installed (see [Home page widget](#home-page-widget-1) below).
- **Live updates** arrive once the Backstage signals plugins are installed, and open boards refresh in real time (see [Live updates](#live-updates-signals) below).

## 🖥️ Usage

After installation, navigate to the `/roadmap` route in your Backstage instance. From there, you can:

- View the current roadmap
- Vote on features
- Suggest new features
- Comment on existing features
- (Admins) Manage feature statuses

## ⚙️ Configuration

### Permissions

The plugin defines two permissions:

| Permission       | What it gates                                                                    |
| ---------------- | -------------------------------------------------------------------------------- |
| `roadmap.create` | The **Suggest Feature** button and the create-feature endpoint                   |
| `roadmap.admin`  | Admin actions such as changing status, editing/deleting features, and reordering |

How they resolve depends on whether the Backstage permission framework is enabled (`permission.enabled` in `app-config.yaml`):

- **Framework disabled (or unset):** everyone can suggest features. Admin access is granted via the `roadmap.adminUsers` list:

  ```yaml
  roadmap:
    adminUsers:
      - user:default/admin1
      - user:default/admin2
  ```

- **Framework enabled:** your permission policy decides. You must have `@backstage/plugin-permission-backend` **and a policy** installed (e.g. the allow-all policy module, or your own policy that allows `roadmap.create` / `roadmap.admin`).

> ⚠️ **Gotcha:** with `permission.enabled: true` but no permission backend or a policy that denies by default, the Suggest Feature button is hidden for **everyone**, including users in `roadmap.adminUsers`. That list only short-circuits the roadmap backend's own checks, while the frontend button goes through the permission framework.

### Notifications

If the [Backstage notifications plugin](https://backstage.io/docs/notifications/) is installed, the roadmap sends notifications automatically. No extra configuration is needed, and the roadmap works unchanged without it.

| Event                         | Who is notified                  | Topic            |
| ----------------------------- | -------------------------------- | ---------------- |
| A feature's status changes    | The feature's author             | `status-changes` |
| Someone comments on a feature | The feature's author             | `comments`       |
| A new feature is suggested    | Everyone in `roadmap.adminUsers` | `new-features`   |
| Someone mentions a user       | The mentioned user               | `mentions`       |

Details worth knowing:

- Users are never notified about their own actions (an admin moving their own suggestion, an author commenting on their own feature, etc.).
- Each event uses its own topic, so users can mute individual topics (or the whole roadmap plugin) in their Backstage notification settings. No custom settings needed.
- Typing `@` in a comment or a feature description suggests users from the catalog. Only mentioned users that exist in the catalog are notified, at most 10 per comment or description. A mentioned author gets the mention in place of the usual comment notification, and editing a description only notifies people the edit added.
- Repeat notifications for the same feature replace the earlier one, so five comments on a suggestion show as one unread notification, not five. The same goes for status changes and mentions.
- Notifications use the acting user's display name from the catalog, and fall back to the username.
- Notification links point at `/roadmap?feature=<id>`, which opens the feature's details drawer directly.

#### Why new-suggestion recipients come from config, not the permission framework

The permission framework decides what admins may do, but it cannot enumerate who the admins are (it only answers per-request "is this user allowed?" questions), so notification recipients come from `roadmap.adminUsers`. The list accepts **group refs**, and the notifications backend expands membership from the catalog. If you use an RBAC plugin, point it at the same catalog group your roles are bound to and membership stays managed in one place:

```yaml
roadmap:
  adminUsers:
    - group:default/devex-team
```

### Search

Roadmap features can be indexed into Backstage global search with the optional collator module:

```
yarn --cwd packages/backend add @rothenbergt/backstage-plugin-search-backend-module-roadmap
```

```typescript
backend.add(
  import('@rothenbergt/backstage-plugin-search-backend-module-roadmap'),
);
```

See the [module README](plugins/search-backend-module-roadmap/README.md) for schedule configuration.

Roadmap results render with their status, vote count, and author. On the new frontend system this works out of the box. On the legacy frontend system, render the exported component for `roadmap` results in your search page (`packages/app/src/components/search/SearchPage.tsx`):

```tsx
import { RoadmapSearchResultListItem } from '@rothenbergt/backstage-plugin-roadmap';

<SearchResult>
  {({ results }) => (
    <List>
      {results.map(({ type, document, highlight }) =>
        type === 'roadmap' ? (
          <RoadmapSearchResultListItem
            key={document.location}
            result={document}
            highlight={highlight}
          />
        ) : (
          <DefaultResultListItem key={document.location} result={document} />
        ),
      )}
    </List>
  )}
</SearchResult>;
```

### Home page widget

The plugin ships a roadmap card for the [Backstage home page](https://backstage.io/docs/getting-started/homepage). It lists roadmap features with their vote count and status, lets people vote in place, links each feature to its details, and links to the full roadmap.

It needs the home plugin in your app:

```
yarn --cwd packages/app add @backstage/plugin-home
```

With that installed the widget is picked up automatically. Open the home page, click **Edit**, then **Add widget**, and pick **Roadmap**. To put it on the home page for everyone by default, add it to the home page's default layout in `app-config.yaml`:

```yaml
app:
  extensions:
    - page:home:
        config:
          defaultConfig:
            - component: HomePageRoadmapFeatures
              column: 0
              row: 0
              width: 6
              height: 6
```

Each user can tune their own card from the home page's edit mode (the gear icon on the card):

| Setting            | Default                         | What it does                            |
| ------------------ | ------------------------------- | --------------------------------------- |
| Statuses           | Suggested, Planned, In Progress | Which statuses to list                  |
| Sort by            | Most voted                      | Most voted or newest first              |
| Number of features | 5                               | How many features to show, from 1 to 20 |

Columns hidden on the board stay hidden in the widget. The widget is an extension for the new frontend system (`home-page-widget:roadmap/features`), like the rest of the plugin.

### Live updates (signals)

If the [Backstage signals plugin](https://backstage.io/docs/notifications/#optional-add-signals) is installed (`@backstage/plugin-signals-backend` in the backend, `@backstage/plugin-signals` in the app), open roadmap boards refresh automatically when anything changes. New suggestions appear, vote counts tick up, and cards move between columns without a page reload. No configuration needed, and everything works unchanged without signals because the board just falls back to regular refetching.

### Events (for integrators)

The backend publishes every change to the Backstage [events service](https://github.com/backstage/backstage/tree/master/plugins/events-node) on the `roadmap` topic, with the action in the event metadata: `create_feature`, `update_feature`, `delete_feature`, `change_feature_status`, `toggle_vote`, `create_comment`, `delete_comment`, `reorder_board`. Subscribe from your own backend module to build automations like webhooks, analytics, or syncing accepted features to a tracker:

```typescript
events.subscribe({
  id: 'my-roadmap-listener',
  topics: ['roadmap'],
  onEvent: async params => {
    // params.eventPayload has the feature/comment and the acting user
  },
});
```

### Actions (MCP)

The backend registers three actions with the Backstage [actions registry](https://backstage.io/docs/backend-system/core-services/actions-registry), so AI agents can use the roadmap through the [MCP Actions Backend](https://backstage.io/docs/ai/mcp-actions):

- `roadmap:list-features` lists the features on the board, optionally for a single status
- `roadmap:get-feature` returns one feature with its comments
- `roadmap:suggest-feature` suggests a new feature

MCP clients see these tools with a dot instead of the colon, for example `roadmap.list-features`.

Actions run as the calling user and follow the same rules as the UI. A suggestion needs the `roadmap.create` permission and sends the usual notifications and events. To expose them, install `@backstage/plugin-mcp-actions-backend` and add the plugin as an action source:

```yaml
backend:
  actions:
    pluginSources:
      - roadmap
```

### Page title and subtitle

The roadmap page uses the standard Backstage page header. Optional `roadmap.page` in `app-config.yaml` sets the page title and the line of text under it. Omit either key to use its default, shown here. An empty string (`''`) causes the roadmap backend plugin to fail initialization.

```yaml
roadmap:
  page:
    title: Public Roadmap
    subtitle: Shape the Future with Us
```

Like the board columns below, the backend reads these and serves them to the UI via `GET /features/board-config`.

### Sidebar entry

The plugin adds a **Roadmap** item to the sidebar on its own. Its label is separate from `roadmap.page.title`. It comes from the plugin title, which you can change through the page extension config. The same label shows in the small plugin bar above the page title, so set both if you want one name everywhere:

```yaml
app:
  extensions:
    - page:roadmap:
        config:
          title: Ideas
```

To move the item or leave it out of the sidebar, use your app's own navigation content (a `NavContentBlueprint` extension), where `page:roadmap` is one of the `navItems`. See NavContent in the Backstage [extension blueprints docs](https://backstage.io/docs/frontend-system/building-plugins/common-extension-blueprints).

### Board columns (labels and visibility)

Optional `roadmap.columns` in `app-config.yaml` customizes each status column on the roadmap board. The backend merges your entries with built-in defaults and exposes the resolved layout to the UI via `GET /features/board-config` (so the browser does not parse this YAML itself).

Add a list under `columns`. Each item supports:

| Field             | Description                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `status`          | One of: `Suggested`, `Planned`, `In Progress` (quote in YAML if needed), `Completed`, `Declined`. Unknown values are ignored.                          |
| `title`           | Column heading shown on the board (optional, defaults to the status name).                                                                             |
| `visible`         | If `false`, that column is hidden on the board and features in that status are omitted from the default feature list (smaller API payloads). Optional. |
| `retentionDays`   | Positive number that hides features older than this many days in the default list (**database** datasource only). Optional, omit for no retention.     |
| `retentionAnchor` | Chooses which timestamp retention uses, either `created` or `updated` (default `updated`).                                                             |

**Defaults:** Every status has a column. **In Progress** is included but **`visible: false` by default**, so the board matches the classic four-column layout until you turn it on. Other statuses default to visible.

**Example** showing every optional field (retention only affects the **database** datasource):

```yaml
roadmap:
  columns:
    - status: Suggested
      title: Ideas
      visible: true
      retentionDays: 90
      retentionAnchor: created
    - status: Planned
      title: Committed
      visible: true
      retentionDays: 365
      retentionAnchor: updated
    - status: 'In Progress'
      title: Active work
      visible: true
    - status: Completed
      title: Shipped
      visible: true
      retentionDays: 30
      retentionAnchor: updated
    - status: Declined
      title: Not doing
      visible: false
```

With the **GitLab** datasource, column labels and visibility still apply to how lists are filtered and labeled, while retention and “show beyond retention” remain **database-only** (see the [roadmap-backend README](plugins/roadmap-backend/README.md) for API details).

## 🦊 (Optional) GitLab Integration

By default, the plugin stores data in a plugin database. You can optionally use a GitLab project or an entire GitLab group as the backend datasource, where roadmap features are stored as GitLab issues.

### How It Works

- Features are created as GitLab issues with a `roadmap` label
- Feature status is tracked via scoped labels (e.g. `roadmap::Suggested`, `roadmap::In Progress`)
- Votes and comments are stored as issue notes
- All existing plugin functionality (voting, commenting, status management) works seamlessly through the GitLab API

### Scope and Limits

GitLab mode treats issues as the source of truth, which comes with a few deliberate boundaries:

- Features, votes, and comments created through the plugin carry the real Backstage user (embedded in hidden tags), so attribution is exact. Issues created directly in GitLab show their GitLab username as a best-effort author instead.
- Mentions are saved in GitLab as inline code with a hidden marker, so GitLab does not ping its own users. Only mentions written through the plugin send notifications, not text typed directly in GitLab.
- Vote counts are derived from hidden marker notes, so loading the board enumerates notes per issue (softened by a short cache). This works well for modest roadmaps, but if you expect many hundreds of features with heavy voting, the database datasource is the better fit.
- Vote tallies are eventually consistent under concurrent voting. Duplicate markers from simultaneous toggles are cleaned up on the next unvote.

### Project Mode

Set the datasource to `gitlab` and provide your GitLab connection details in `app-config.yaml`:

```yaml
roadmap:
  source: gitlab
  gitlab:
    apiBaseUrl: https://gitlab.com/api/v4
    token: ${GITLAB_TOKEN}
    projectId: 'your-group/your-project'
```

### Group Mode

You can also aggregate roadmap issues across all projects in a GitLab group. Use `groupId` instead of `projectId`:

```yaml
roadmap:
  source: gitlab
  gitlab:
    apiBaseUrl: https://gitlab.com/api/v4
    token: ${GITLAB_TOKEN}
    groupId: 'my-group'
    defaultProjectId: 'my-group/my-project'
```

In group mode, the plugin queries issues at the group level and caches the project each issue belongs to so that subsequent operations (voting, commenting, status updates) target the correct project. The `defaultProjectId` specifies which project new features are created in.

### Configuration Reference

| Field                     | Description                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `source`                  | Set to `gitlab` to enable the GitLab datasource (defaults to `database`)                                              |
| `gitlab.apiBaseUrl`       | Base URL for the GitLab API                                                                                           |
| `gitlab.token`            | Personal access token with API access to the project or group                                                         |
| `gitlab.projectId`        | GitLab project ID (numeric) or path (e.g. `your-group/your-project`). Mutually exclusive with `groupId`               |
| `gitlab.groupId`          | GitLab group ID or path. Queries roadmap issues across all projects in the group. Mutually exclusive with `projectId` |
| `gitlab.defaultProjectId` | Project where new features are created when using group mode. Required for creating features in group mode            |

> **Note:** Exactly one of `projectId` or `groupId` must be provided.

## 🤝 Contributing

We welcome contributions! Here's how to get started.

### Development Setup

1. Fork and clone the repository
2. Install dependencies with `yarn install`
3. Start the dev environment with `yarn dev` (runs the standalone frontend at `localhost:3000` and backend at `localhost:7007` with guest auth, an in-memory database, an allow-all permission policy, plus the catalog, notifications, signals, and search backends so everything is testable locally)

   When testing notifications locally, you act as the guest user, and self-notifications are excluded, so the interesting sends target the second configured admin (`user:default/roadmap-admin` in the dev `app-config.yaml`). Create a feature as guest and watch the notifications backend logs (or `GET /api/notifications` with a token for that user). The dev frontend also has a Notifications page at `/notifications` and a customizable home page with the roadmap widget at `/home`. Search can be verified after the collator's initial delay with `GET /api/search/query?term=<word>`.

4. Make your changes
5. Run tests with `yarn test:all` (locally the database store tests run on sqlite only. To run them on Postgres too, start Docker and set `CI=1`, or point `BACKSTAGE_TEST_DATABASE_POSTGRES16_CONNECTION_STRING` at a Postgres 16 server. CI provides Postgres as a service container and runs both.)
6. Run lint with `yarn lint:all`

**`jwa` resolutions:** `jws` v3 depends on `jwa` 1.x and `jws` v4 on `jwa` 2.x, so root `package.json` pins both majors separately. Replacing them with one version would break one of those stacks unless upstream upgrades.

### Creating a Changeset

This project uses [Changesets](https://github.com/changesets/changesets) to manage versions and releases. When you make a change that affects users, you need to create a changeset.

1. Run `yarn changeset`
2. Select which packages are affected (use space to select, enter to confirm)
3. Choose the type of change:
   - **patch** - Bug fixes, minor updates
   - **minor** - New features, non-breaking changes
   - **major** - Breaking changes
4. Write a short description of your changes
5. Commit the changeset file along with your changes

### Pull Request Process

1. Create a changeset if needed (see above)
2. Push your changes to your fork
3. Open a Pull Request with a clear description
4. Wait for CI checks to pass
5. A maintainer will review your PR

Once merged, your changeset will automatically trigger a "Version Packages" PR, which when merged, publishes the new version to npm!
