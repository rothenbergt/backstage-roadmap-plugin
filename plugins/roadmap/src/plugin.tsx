import {
  createFrontendPlugin,
  PageBlueprint,
  ApiBlueprint,
} from '@backstage/frontend-plugin-api';
import {
  discoveryApiRef,
  fetchApiRef,
  identityApiRef,
} from '@backstage/core-plugin-api';
import MapIcon from '@material-ui/icons/Map';
import { SearchResultListItemBlueprint } from '@backstage/plugin-search-react/alpha';
import { HomePageWidgetBlueprint } from '@backstage/plugin-home-react/alpha';
import { rootRouteRef } from './routes';
import { roadmapApiRef, RoadmapApiClient } from './api';
import { roadmapHomeWidgetParams } from './components/RoadmapHomeWidget/widgetParams';

const roadmapApi = ApiBlueprint.make({
  params: defineParams =>
    defineParams({
      api: roadmapApiRef,
      deps: {
        discoveryApi: discoveryApiRef,
        fetchApi: fetchApiRef,
        identityApi: identityApiRef,
      },
      factory: ({ discoveryApi, fetchApi, identityApi }) =>
        new RoadmapApiClient({ discoveryApi, fetchApi, identityApi }),
    }),
});

const roadmapPage = PageBlueprint.make({
  params: {
    path: '/roadmap',
    routeRef: rootRouteRef,
    // The board renders its own header, with the title and subtitle from the
    // roadmap.page config.
    noHeader: true,
    loader: () =>
      import('./RoadmapPageComponent').then(m => <m.WrappedRoadmapComponent />),
  },
});

const roadmapSearchResultListItem = SearchResultListItemBlueprint.make({
  name: 'roadmap',
  params: {
    predicate: result => result.type === 'roadmap',
    component: () =>
      import('./components/RoadmapSearchResultListItem').then(
        m => m.RoadmapSearchResultListItem,
      ),
  },
});

// Shows up on the home page when @backstage/plugin-home is installed
const roadmapHomeWidget = HomePageWidgetBlueprint.make({
  name: 'features',
  params: roadmapHomeWidgetParams,
});

/**
 * The Roadmap plugin provides a public roadmap of features with voting and commenting.
 *
 * @public
 */
export const roadmapPlugin = createFrontendPlugin({
  pluginId: 'roadmap',
  title: 'Roadmap',
  icon: <MapIcon fontSize="inherit" />,
  extensions: [
    roadmapPage,
    roadmapApi,
    roadmapSearchResultListItem,
    roadmapHomeWidget,
  ],
  routes: {
    root: rootRouteRef,
  },
});
