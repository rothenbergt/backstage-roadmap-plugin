---
'@rothenbergt/backstage-plugin-roadmap': minor
---

Added a roadmap widget for the Backstage home page. It lists roadmap features with their vote count and status, lets people vote in place, links each feature to its details, and links to the full roadmap. With `@backstage/plugin-home` installed it shows up in the home page's "Add widget" dialog as "Roadmap" (extension `home-page-widget:roadmap/features`, widget name `HomePageRoadmapFeatures`). Each user can choose which statuses to show, whether to sort by most voted or newest, and how many features to list from the home page's widget settings.
