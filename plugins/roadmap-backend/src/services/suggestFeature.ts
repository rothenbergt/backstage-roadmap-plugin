import { BackstageCredentials } from '@backstage/backend-plugin-api';
import { InputError, NotAllowedError } from '@backstage/errors';
import {
  Feature,
  NewFeature,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import { RouterOptions } from '../routes/router';
import { getAdminUsers } from '../config';
import { FeatureService } from './FeatureService';
import { MentionService } from './MentionService';
import { PermissionService } from './PermissionService';
import { RoadmapEventPublisher } from './RoadmapEventPublisher';
import { RoadmapNotificationService } from './RoadmapNotificationService';

/**
 * The services behind feature writes, shared by the features router and the
 * registered actions so both behave the same.
 */
export interface FeatureServices {
  logger: RouterOptions['logger'];
  featureService: FeatureService;
  permissionService: PermissionService;
  mentionService: MentionService;
  eventPublisher: RoadmapEventPublisher;
  roadmapNotifications?: RoadmapNotificationService;
}

export function createFeatureServices(options: RouterOptions): FeatureServices {
  const { logger, db, boardColumns, datasource } = options;
  return {
    logger,
    featureService: new FeatureService(db, logger, boardColumns, datasource),
    permissionService: new PermissionService(options),
    mentionService: new MentionService(logger, options.catalog),
    eventPublisher: new RoadmapEventPublisher(
      logger,
      options.events,
      options.signals,
    ),
    roadmapNotifications: options.notifications
      ? new RoadmapNotificationService(
          options.notifications,
          logger,
          getAdminUsers(options.config),
          options.catalog,
          options.auth,
        )
      : undefined,
  };
}

// Fire-and-forget: the catalog lookup and the send may not fail the request.
export function notifyDescriptionMentions(
  services: FeatureServices,
  feature: Feature,
  actor: string,
  credentials: BackstageCredentials,
  alreadyTold: string[],
): void {
  const { logger, mentionService, roadmapNotifications } = services;
  mentionService
    .usersToNotify(feature.description, actor, credentials, alreadyTold)
    .then(mentioned => {
      roadmapNotifications?.notifyMentioned(
        feature,
        mentioned,
        actor,
        'description',
      );
    })
    .catch(error => {
      logger.warn(
        `Failed to notify users mentioned in feature ${feature.id}: ${error}`,
      );
    });
}

/**
 * Suggests a feature as the user behind the credentials: permission check,
 * create, then notifications, events and mentions.
 */
export async function suggestFeature(
  services: FeatureServices,
  input: NewFeature,
  credentials: BackstageCredentials,
): Promise<Feature> {
  const { featureService, permissionService } = services;
  const username = await permissionService.getUsername(credentials);
  const canCreate = await permissionService.canCreateFeature(
    credentials,
    username,
  );
  if (!canCreate) {
    throw new NotAllowedError(
      'User does not have permission to create features',
    );
  }
  const { title, description } = input;

  if (!title || typeof title !== 'string') {
    throw new InputError('Title is required');
  }
  if (!description || typeof description !== 'string') {
    throw new InputError('Description is required');
  }

  const feature = await featureService.addFeature(
    { title, description },
    username,
  );
  services.roadmapNotifications?.notifyFeatureCreated(feature, username);
  services.eventPublisher.featureCreated(feature, username);
  notifyDescriptionMentions(services, feature, username, credentials, []);
  return feature;
}
