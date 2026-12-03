import {
  BackstageCredentials,
  LoggerService,
} from '@backstage/backend-plugin-api';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { findUserMentions } from '@rothenbergt/backstage-plugin-roadmap-common';

// Extra mentions still render as links but do not send a notification.
const MAX_NOTIFIED_MENTIONS = 10;

/**
 * Works out who to notify for the mentions in a piece of text.
 */
export class MentionService {
  constructor(
    private readonly logger: LoggerService,
    private readonly catalog?: CatalogService,
  ) {}

  /**
   * Mentioned users that exist in the catalog and the author is allowed to
   * see. Never the author, never anyone in `alreadyTold` (people who have
   * heard about this text some other way), and capped so one message cannot
   * notify a whole organization. Resolves to nobody when the catalog cannot
   * be asked, so a mention never notifies a user that does not exist.
   */
  async usersToNotify(
    text: string,
    author: string,
    credentials: BackstageCredentials,
    alreadyTold: string[] = [],
  ): Promise<string[]> {
    const excluded = [author, ...alreadyTold].map(ref =>
      ref.toLocaleLowerCase('en-US'),
    );
    const mentioned = findUserMentions(text)
      .filter(ref => !excluded.includes(ref))
      .slice(0, MAX_NOTIFIED_MENTIONS);
    if (mentioned.length === 0 || !this.catalog) {
      return [];
    }
    try {
      const { items } = await this.catalog.getEntitiesByRefs(
        { entityRefs: mentioned, fields: ['kind'] },
        { credentials },
      );
      return mentioned.filter((_ref, index) => items[index]);
    } catch (error) {
      this.logger.warn(`Failed to look up mentioned users: ${error}`);
      return [];
    }
  }
}
