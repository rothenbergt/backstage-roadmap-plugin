---
'@rothenbergt/backstage-plugin-roadmap-backend': minor
'@rothenbergt/backstage-plugin-roadmap-common': minor
'@rothenbergt/backstage-plugin-roadmap': minor
---

The roadmap page header is now configurable. Optional `roadmap.page.title` and `roadmap.page.subtitle` in `app-config.yaml` replace the default "Public Roadmap" and "Shape the Future with Us" text, so the board can be repurposed under a different name. The backend serves both through `GET /features/board-config`, and the frontend falls back to the defaults when talking to a backend that does not send them yet. To use a custom header, upgrade the backend and frontend plugins together.
