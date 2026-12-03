---
'@rothenbergt/backstage-plugin-roadmap-backend': minor
---

Register roadmap actions with the Backstage actions registry so AI agents can use the roadmap through the MCP Actions Backend: `roadmap:list-features`, `roadmap:get-feature` and `roadmap:suggest-feature`. Actions run as the calling user and use the same permission checks, notifications and events as the UI. Add `roadmap` to `backend.actions.pluginSources` to expose them.
