import { type HomePageWidgetBlueprintParams } from '@backstage/plugin-home-react/alpha';
import { FeatureStatus } from '@rothenbergt/backstage-plugin-roadmap-common';

export type RoadmapHomeWidgetSettings = {
  statuses?: FeatureStatus[];
  sort?: 'votes' | 'newest';
  limit?: number;
};

// The home page only stores settings once a user saves the settings dialog,
// so the widget falls back to these and the schema advertises the same values.
export const DEFAULT_WIDGET_SETTINGS: Required<RoadmapHomeWidgetSettings> = {
  statuses: [
    FeatureStatus.Suggested,
    FeatureStatus.Planned,
    FeatureStatus.InProgress,
  ],
  sort: 'votes',
  limit: 5,
};

export const roadmapHomeWidgetParams = {
  name: 'HomePageRoadmapFeatures',
  title: 'Roadmap',
  description: 'Shows roadmap features with their status and vote count',
  components: () =>
    import('./RoadmapHomeWidget').then(m => ({
      Content: m.Content,
      Actions: m.Actions,
    })),
  layout: {
    width: { minColumns: 3, defaultColumns: 6 },
    height: { minRows: 4, defaultRows: 6 },
  },
  settings: {
    schema: {
      title: 'Roadmap settings',
      type: 'object',
      properties: {
        statuses: {
          title: 'Statuses',
          type: 'array',
          uniqueItems: true,
          minItems: 1,
          items: {
            type: 'string',
            enum: Object.values(FeatureStatus),
          },
          default: DEFAULT_WIDGET_SETTINGS.statuses,
        },
        sort: {
          title: 'Sort by',
          type: 'string',
          oneOf: [
            { const: 'votes', title: 'Most voted' },
            { const: 'newest', title: 'Newest' },
          ],
          default: DEFAULT_WIDGET_SETTINGS.sort,
        },
        limit: {
          title: 'Number of features',
          type: 'integer',
          minimum: 1,
          maximum: 20,
          default: DEFAULT_WIDGET_SETTINGS.limit,
        },
      },
    },
    uiSchema: {
      statuses: { 'ui:widget': 'checkboxes' },
    },
  },
} satisfies HomePageWidgetBlueprintParams;
