import { createDevApp } from '@backstage/frontend-dev-utils';
import {
  createFrontendModule,
  createRouteRef,
  PageBlueprint,
} from '@backstage/frontend-plugin-api';
import { SignInPageBlueprint } from '@backstage/plugin-app-react';
import { Content, SignInPage } from '@backstage/core-components';
import catalogPlugin from '@backstage/plugin-catalog/alpha';
import homePlugin from '@backstage/plugin-home/alpha';
import { UserNotificationSettingsCard } from '@backstage/plugin-notifications';
import notificationsPlugin from '@backstage/plugin-notifications/alpha';
import searchPlugin from '@backstage/plugin-search/alpha';
import signalsPlugin from '@backstage/plugin-signals/alpha';
import userSettingsPlugin from '@backstage/plugin-user-settings/alpha';
import SettingsIcon from '@material-ui/icons/Tune';
import roadmapPlugin from '../src';

// The dev backend requires a signed-in user, so offer guest sign-in. This
// replaces the default sign-in page, which the dev app disables.
const guestSignIn = createFrontendModule({
  pluginId: 'app',
  extensions: [
    SignInPageBlueprint.make({
      params: {
        loader: async () => props =>
          <SignInPage {...props} auto providers={['guest']} />,
      },
    }),
  ],
});

// In a real app this card lives on the user settings page; the dev app
// mounts it on its own page so per-topic toggles can be tried out. The route
// ref and icon are what put the page in the sidebar.
const notificationSettings = createFrontendModule({
  pluginId: 'notifications',
  extensions: [
    PageBlueprint.make({
      name: 'settings',
      params: {
        path: '/notification-settings',
        title: 'Notification Settings',
        icon: <SettingsIcon fontSize="inherit" />,
        routeRef: createRouteRef(),
        loader: async () => (
          <Content>
            <UserNotificationSettingsCard />
          </Content>
        ),
      },
    }),
  ],
});

// Runs the published plugin the way an adopting app would, next to the
// plugins it integrates with.
createDevApp({
  features: [
    roadmapPlugin,
    // Catalog pages so author/commenter entity refs resolve and link somewhere
    catalogPlugin,
    // Home page, where the roadmap widget registers itself
    homePlugin,
    notificationsPlugin,
    notificationSettings,
    // Search page picks up the roadmap result list item extension
    searchPlugin,
    // Provides the SignalApi so the board's live updates work in the dev app
    signalsPlugin,
    // Settings page with the theme switcher, handy for checking dark mode
    userSettingsPlugin,
    guestSignIn,
  ],
});
