---
'@rothenbergt/backstage-plugin-roadmap': patch
'@rothenbergt/backstage-plugin-roadmap-backend': patch
---

Fixes from a round of live testing.

- The keyboard keeps working after an admin changes a feature's status
- The board, the details drawer and the home page widget stay on screen when a refresh in the background fails, and they catch up when you come back from another page
- A double click on Post Comment posts one comment
- Pasting more than fits into a comment keeps the part that fits
- The Status control shows the right value for a feature in a hidden column
- Moving the caret back into a finished mention no longer opens the suggestions
- Deleting a feature no longer reports an error about loading it
- On touch screens, tapping the edge of a card no longer moves it
- Tables, lists and code blocks in descriptions and comments no longer leave big gaps or run off the side
- The drawer fits on phone screens and long words wrap on the search page
- Descriptions are limited to 5,000 characters
- Comments made in the same second are listed newest first
