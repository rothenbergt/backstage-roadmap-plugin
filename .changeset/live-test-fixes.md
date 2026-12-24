---
'@rothenbergt/backstage-plugin-roadmap': patch
'@rothenbergt/backstage-plugin-roadmap-backend': patch
---

Fixes from a round of live testing.

- The keyboard keeps working after an admin changes a feature's status
- The board stays on screen when a refresh in the background fails, and it catches up when you come back to it from another page
- A double click on Post Comment posts one comment
- Pasting more than fits into a comment keeps the part that fits
- The status of a feature in a hidden column shows in the drawer
- On touch screens, tapping the edge of a card no longer moves it
- Tables, lists and code blocks in descriptions and comments no longer leave big gaps or run off the side
- The drawer fits on phone screens and long words wrap on the search page
- Descriptions are limited to 5,000 characters
- Comments made in the same second are listed newest first
