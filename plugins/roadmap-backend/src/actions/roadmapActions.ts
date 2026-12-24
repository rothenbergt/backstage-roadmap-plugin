import { ActionsRegistryService } from '@backstage/backend-plugin-api/alpha';
import { FeatureStatus } from '@rothenbergt/backstage-plugin-roadmap-common';
import { RouterOptions } from '../routes/router';
import { CommentService } from '../services/CommentService';
import { DESCRIPTION_MAX_LENGTH } from '../services/FeatureService';
import {
  createFeatureServices,
  suggestFeature,
} from '../services/suggestFeature';

// The zod instance the registry hands to schema callbacks.
type Zod = Parameters<
  Extract<
    Parameters<ActionsRegistryService['register']>[0]['schema']['input'],
    (...args: any[]) => unknown
  >
>[0];

const featureSchema = (z: Zod) =>
  z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    status: z.nativeEnum(FeatureStatus),
    votes: z.number(),
    author: z.string().describe('User who suggested it'),
    createdAt: z.string(),
    updatedAt: z.string(),
  });

/**
 * Registers the roadmap actions with the actions registry, which is what the
 * MCP backend exposes to AI agents. They run as the calling user and use the
 * same services as the HTTP routes.
 */
export function registerRoadmapActions(
  actionsRegistry: ActionsRegistryService,
  options: RouterOptions,
): void {
  const services = createFeatureServices(options);
  const { featureService } = services;
  const commentService = new CommentService(
    options.db,
    options.logger,
    options.datasource,
  );

  actionsRegistry.register({
    name: 'list-features',
    title: 'List Roadmap Features',
    description:
      'List the features on the roadmap board with their status and vote count, optionally only those in one status. Features in a status whose column is hidden on the board are not listed.',
    attributes: { readOnly: true, destructive: false, idempotent: true },
    schema: {
      input: z =>
        z.object({
          status: z
            .nativeEnum(FeatureStatus)
            .optional()
            .describe('Only return features in this status'),
        }),
      output: z => z.object({ features: z.array(featureSchema(z)) }),
    },
    async action({ input }) {
      const features = await featureService.listFeaturesForBoard(false);
      return {
        output: {
          features: input.status
            ? features.filter(feature => feature.status === input.status)
            : features,
        },
      };
    },
  });

  actionsRegistry.register({
    name: 'get-feature',
    title: 'Get Roadmap Feature',
    description: 'Get a single roadmap feature by its ID, with its comments.',
    attributes: { readOnly: true, destructive: false, idempotent: true },
    schema: {
      input: z =>
        z.object({
          id: z.string().describe('ID of the feature, as returned by the list'),
        }),
      output: z =>
        z.object({
          feature: featureSchema(z),
          comments: z.array(
            z.object({
              id: z.string(),
              author: z.string(),
              text: z.string(),
              createdAt: z.string(),
              updatedAt: z.string(),
            }),
          ),
        }),
    },
    async action({ input }) {
      const feature = await featureService.getFeatureById(input.id);
      const comments = await commentService.getCommentsByFeatureId(input.id);
      return { output: { feature, comments } };
    },
  });

  actionsRegistry.register({
    name: 'suggest-feature',
    title: 'Suggest Roadmap Feature',
    description:
      'Suggest a new feature for the roadmap as the current user. It starts in the Suggested status. Mention a user in the description with @ and their entity ref, like @user:default/jane.doe.',
    attributes: { readOnly: false, destructive: false, idempotent: false },
    schema: {
      input: z =>
        z.object({
          title: z.string().max(100).describe('Short title of the feature'),
          description: z
            .string()
            .max(DESCRIPTION_MAX_LENGTH)
            .describe('What the feature is and why it is useful (markdown)'),
        }),
      output: z => z.object({ feature: featureSchema(z) }),
    },
    async action({ input, credentials }) {
      const feature = await suggestFeature(services, input, credentials);
      return { output: { feature } };
    },
  });
}
