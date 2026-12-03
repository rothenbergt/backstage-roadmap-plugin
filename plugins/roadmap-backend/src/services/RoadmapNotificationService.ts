import { AuthService, LoggerService } from '@backstage/backend-plugin-api';
import { UserEntity } from '@backstage/catalog-model';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { NotificationService } from '@backstage/plugin-notifications-node';
import { Feature } from '@rothenbergt/backstage-plugin-roadmap-common';

const featureLink = (id: string) =>
  `/roadmap?feature=${encodeURIComponent(id)}`;

// A newer notification with the same scope replaces the earlier one, so a
// busy feature does not pile up notifications.
const featureScope = (id: string, kind: string) => `feature:${id}:${kind}`;

/**
 * Sends roadmap notifications through the Backstage notifications service.
 *
 * Every send is fire-and-forget: failures are logged and never propagate to
 * the request that triggered them, so the roadmap works with or without the
 * notifications backend installed.
 *
 * Topics (`new-features`, `status-changes`, `comments`, `mentions`) give users
 * per-topic toggles in Backstage's built-in notification settings.
 */
export class RoadmapNotificationService {
  constructor(
    private readonly notifications: NotificationService,
    private readonly logger: LoggerService,
    private readonly adminUsers: string[],
    private readonly catalog?: CatalogService,
    private readonly auth?: AuthService,
  ) {}

  /** New feature suggested: notify configured admins, excluding the author. */
  async notifyFeatureCreated(feature: Feature, actor: string): Promise<void> {
    const recipients = this.adminUsers.filter(ref => ref !== actor);
    if (recipients.length === 0) {
      // The permission framework is a decision API and cannot enumerate which
      // users hold roadmap.admin, so recipients always come from
      // roadmap.adminUsers (user or group refs), even in framework mode.
      this.logger.debug(
        'No roadmap.adminUsers configured; skipping new-feature notification',
      );
      return;
    }
    this.send({
      recipients: { type: 'entity', entityRef: recipients },
      payload: {
        title: `New roadmap suggestion: ${feature.title}`,
        description: `${await this.displayName(
          actor,
        )} suggested a new feature for the roadmap.`,
        link: featureLink(feature.id),
        topic: 'new-features',
      },
    });
  }

  /** Status changed: notify the feature author, unless they made the change. */
  notifyStatusChanged(
    feature: Feature,
    previousStatus: string,
    actor: string,
  ): void {
    if (!feature.author || feature.author === actor) {
      return;
    }
    this.send({
      recipients: { type: 'entity', entityRef: feature.author },
      payload: {
        title: `Your roadmap suggestion moved to ${feature.status}`,
        description: `"${feature.title}" changed from ${previousStatus} to ${feature.status}.`,
        link: featureLink(feature.id),
        topic: 'status-changes',
        scope: featureScope(feature.id, 'status'),
      },
    });
  }

  /** New comment: notify the feature author, unless they wrote it. */
  async notifyCommentAdded(feature: Feature, commenter: string): Promise<void> {
    if (!feature.author || feature.author === commenter) {
      return;
    }
    this.send({
      recipients: { type: 'entity', entityRef: feature.author },
      payload: {
        title: `New comment on "${feature.title}"`,
        description: `${await this.displayName(
          commenter,
        )} commented on your roadmap suggestion.`,
        link: featureLink(feature.id),
        topic: 'comments',
        scope: featureScope(feature.id, 'comments'),
      },
    });
  }

  /** Users mentioned in a comment or description. */
  async notifyMentioned(
    feature: Feature,
    mentioned: string[],
    actor: string,
    where: 'comment' | 'description',
  ): Promise<void> {
    if (mentioned.length === 0) {
      return;
    }
    this.send({
      recipients: { type: 'entity', entityRef: mentioned },
      payload: {
        title: `${await this.displayName(actor)} mentioned you on "${
          feature.title
        }"`,
        description:
          where === 'comment'
            ? 'You were mentioned in a comment on a roadmap suggestion.'
            : 'You were mentioned in the description of a roadmap suggestion.',
        link: featureLink(feature.id),
        topic: 'mentions',
        scope: featureScope(feature.id, 'mentions'),
      },
    });
  }

  /**
   * The user's name from the catalog, or the name part of the ref
   * (`user:default/jdoe` gives `jdoe`) when the catalog has nothing better.
   */
  private async displayName(ref: string): Promise<string> {
    const fallback = ref.split('/').pop() ?? ref;
    if (!this.catalog || !this.auth) {
      return fallback;
    }
    try {
      const user = await this.catalog.getEntityByRef(ref, {
        credentials: await this.auth.getOwnServiceCredentials(),
      });
      return (
        (user as UserEntity | undefined)?.spec?.profile?.displayName ||
        user?.metadata.title ||
        fallback
      );
    } catch (error) {
      this.logger.debug(`Failed to look up the name of ${ref}: ${error}`);
      return fallback;
    }
  }

  private send(options: Parameters<NotificationService['send']>[0]): void {
    this.notifications.send(options).catch(error => {
      this.logger.warn(`Failed to send roadmap notification: ${error}`);
    });
  }
}
