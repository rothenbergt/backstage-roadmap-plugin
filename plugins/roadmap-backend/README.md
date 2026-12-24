# Backstage Roadmap Plugin Backend

This is the backend part of the Roadmap Plugin for Backstage, providing API endpoints to manage a public product roadmap with features, voting, and comments.

## Architecture

This plugin follows a layered architecture with clear separation of concerns:

### 1. Database Layer

- **RoadmapDatabaseClient**: A thin aggregate over per-table stores (**FeaturesStore**, **CommentsStore**, **VotesStore**)
- Each store owns its table's queries and maps snake_case rows to the camelCase API types in one place (`database/tables.ts`), so column names never leak past this layer
- Uses transactions for all write operations to ensure data consistency
- Maps database errors to Backstage's error types for consistent error handling
- Store tests run against both sqlite and Postgres via `TestDatabases`

### 2. Service Layer

- Implements business logic and validation rules
- Services include:
  - **FeatureService**: Feature management and validation
  - **CommentService**: Comment creation and retrieval
  - **VoteService**: Vote toggling and counting
  - **PermissionService**: Authorization and permission checks
  - **RoadmapEventPublisher**: Publishes every mutation to the Backstage events bus and broadcasts signals for live board updates (both optional and fire-and-forget; a missing events or signals service never fails a request)
  - **RoadmapNotificationService**: Sends Backstage notifications for status changes, comments, new suggestions, and mentions
  - **MentionService**: Finds the mentioned users that exist in the catalog and should be notified

### 3. Route Layer

- RESTful API endpoints that connect to frontend
- Routes include:
  - `/features`: CRUD operations for roadmap items
  - `/comments`: Add and retrieve comments for features
  - `/votes`: Toggle votes and get vote counts
  - `/permissions`: Check user permissions
- `actions/roadmapActions.ts` registers actions with the Backstage actions registry on top of the same services (see [Actions](#actions))

### 4. Error Handling

- Uses Backstage's built-in error types and middleware
- Errors bubble up through layers and are handled centrally
- Provides consistent error responses with appropriate HTTP status codes

## API Contract

All responses use camelCase field names and ISO 8601 UTC timestamps, regardless of datasource or database dialect. A feature looks like:

```json
{
  "id": "42",
  "title": "Dark mode",
  "description": "Support dark mode",
  "status": "Suggested",
  "author": "user:default/jdoe",
  "votes": 3,
  "boardPosition": 0,
  "createdAt": "2026-07-04T10:15:30.000Z",
  "updatedAt": "2026-07-04T12:00:00.000Z"
}
```

Comments follow the same conventions (`featureId`, `createdAt`, `updatedAt`).

## API Endpoints

### Features

- `GET /features/board-config`: Resolved board columns (labels, visibility, retention settings) and UI capability flags for the active datasource.
- `GET /features`: Roadmap features for the board. With the **database** datasource, the list is filtered server-side using merged board config: hidden columns (`visible: false`) are omitted, and per-status **retention** hides stale items from this response. GitLab mode returns the existing issue list (no retention filtering added server-side).
- `GET /features?includeBeyondRetention=true`: **Database only.** Same column-visibility rules as the default list, but items past their retention window are included. Ignored when `roadmap.source` is `gitlab`.
- `POST /features`: Create a new feature suggestion. The title can be up to 100 characters and the description up to 5,000.
- `GET /features/:id`: Get a specific feature
- `PUT /features/:id/status`: Update feature status (admin only)
- `PUT /features/:id`: Update title and/or description (**database** only; admins always; non-admins only when they are the author and the feature is **Suggested**). Returns **501** for GitLab.
- `DELETE /features/:id`: Delete a feature (**database** only; admin, or author on **Suggested**). Returns **501** for GitLab.
- `PUT /features/reorder`: Reorder features within a status column (**database**, admin). Returns **501** for GitLab.

### Comments

- `GET /comments?featureId=123`: Get comments for a feature
- `POST /comments`: Add a comment to a feature
- `DELETE /comments/:commentId`: Delete a comment (**database**, admin). Returns **501** for GitLab.

### Votes

- `POST /votes/:featureId`: Toggle a vote on a feature
- `GET /votes/:featureId/count`: Get vote count for a feature
- `GET /votes/counts?ids=123,456`: Get vote counts for multiple features
- `GET /votes/user/batch?ids=123,456`: Check which of several features the current user has voted for
- `GET /votes/:featureId/user`: Check if current user has voted

The two batch routes take up to 250 ids per request. `/votes/counts` leaves out ids that do not exist.

### Permissions

- `GET /permissions/check-admin`: Check if current user is an admin

### Health

- `GET /health`: Returns `{ "status": "ok" }`

## Actions

Registered with the Backstage actions registry, which the MCP Actions Backend exposes to AI agents once `roadmap` is listed under `backend.actions.pluginSources`. They run with the caller's credentials.

- `roadmap:list-features`: Features for the board, same list as `GET /features`. Optional `status` filter.
- `roadmap:get-feature`: A feature and its comments
- `roadmap:suggest-feature`: Create a new feature suggestion, same checks and side effects as `POST /features`

These are the registry ids. MCP clients see the tools with a dot instead of the colon, for example `roadmap.list-features`.

## Development

### Board configuration (`app-config.yaml`)

Optional `roadmap.columns` merges with built-in defaults. Each entry may set:

- `status`: One of the `FeatureStatus` values (`Suggested`, `Planned`, `In Progress`, `Completed`, `Declined`).
- `title`: Column label shown in the UI.
- `visible`: When `false`, features in that status are omitted from list endpoints (default board keeps **In Progress** hidden).
- `retentionDays` / `retentionAnchor` (`created` | `updated`): **Database** list filtering only; default list excludes older items; `includeBeyondRetention=true` opts in to the full set (still respecting hidden columns).

Optional `roadmap.page` sets the page header text returned by `GET /features/board-config`:

- `title`: Page header title (default `Public Roadmap`).
- `subtitle`: Text shown below the title (default `Shape the Future with Us`).

### GitLab datasource freeze

When `roadmap.source` is `gitlab`, behavior stays limited to what the GitLab integration already supported: read/list, create feature and comment, voting, and admin status changes via labels. New capabilities (title/description edit, deletes, creator self-service edit/delete, reorder, retention and `includeBeyondRetention`) are **not** implemented for GitLab. The edit, delete and reorder routes return **501 Not Implemented**, the `includeBeyondRetention` parameter is ignored, and the frontend hides those actions based on `GET /features/board-config` capabilities.

### Database Schema

The plugin sets up three main tables:

- **features**: Roadmap items with title, description, status, `board_position` (ordering within a status), etc. Columns are snake_case; the store layer maps them to the camelCase API types.
- **comments**: User comments on features
- **votes**: User votes on features with unique constraint

### Permission Model

- Uses Backstage's permission framework
- Allows configuration of admin users through app-config.yaml
- Supports both config-based permissions and Backstage's permission framework

### Error Handling Strategy

This plugin follows Backstage's error handling patterns:

- `InputError`: For validation failures (400 errors)
- `NotFoundError`: When resources don't exist (404 errors)
- `NotAllowedError`: For authorization failures (403 errors)
- `NotImplementedError`: For actions the GitLab datasource does not support (501 errors)

Errors bubble up through layers to be handled by Backstage's middleware.
