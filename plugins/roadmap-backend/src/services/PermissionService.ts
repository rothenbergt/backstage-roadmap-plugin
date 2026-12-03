import { BackstageCredentials } from '@backstage/backend-plugin-api';
import { PermissionCaller, PermissionServiceInterface } from './types';
import { RouterOptions } from '../routes/router';
import {
  roadmapAdminPermission,
  roadmapCreatePermission,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import { BasicPermission } from '@backstage/plugin-permission-common';
import { NotFoundError, NotAllowedError } from '@backstage/errors';
import { getAdminUsers } from '../config';
import {
  AuthorizeResult,
  DefinitivePolicyDecision,
} from '@backstage/plugin-permission-common';

/**
 * Implementation of the Permission Service
 */
export class PermissionService implements PermissionServiceInterface {
  private readonly options: RouterOptions;

  constructor(options: RouterOptions) {
    this.options = options;
  }

  private async credentialsOf(
    caller: PermissionCaller,
  ): Promise<BackstageCredentials> {
    return 'principal' in caller
      ? caller
      : this.options.httpAuth.credentials(caller);
  }

  async getUsername(caller: PermissionCaller): Promise<string> {
    const { userInfo, logger } = this.options;
    const credentials = await this.credentialsOf(caller);
    if (!credentials) {
      logger.warn('Unauthorized access attempt');
      throw new NotAllowedError('Unauthorized access');
    }
    const user = await userInfo.getUserInfo(credentials);
    const username = user?.userEntityRef?.toString();
    if (!username) {
      logger.warn('User not found');
      throw new NotFoundError('User not found');
    }
    return username;
  }

  async checkPermission(
    caller: PermissionCaller,
    username: string,
    permission: BasicPermission,
  ): Promise<boolean> {
    const { config, logger, permissions } = this.options;
    const adminUsers = getAdminUsers(config);

    // Admin users early exit
    if (adminUsers.includes(username)) {
      return true;
    }

    // Check if permissions service is available
    if (!permissions) {
      return false;
    }

    // Authenticate request credentials
    const credentials = await this.credentialsOf(caller);
    if (!credentials) {
      logger.warn(`Unauthorized access attempt by user ${username}`);
      throw new NotAllowedError('Unauthorized access');
    }

    let decision: DefinitivePolicyDecision = { result: AuthorizeResult.DENY };

    try {
      // Authorize user with permission service
      decision = (
        await permissions.authorize([{ permission }], {
          credentials,
        })
      )[0];

      const isAllowed = decision.result === AuthorizeResult.ALLOW;
      logger.info(
        `Permission ${permission.name} ${
          isAllowed ? 'granted' : 'denied'
        } to user ${username}`,
      );

      return isAllowed;
    } catch (error) {
      logger.error(`Error while authorizing user ${username}`);
      throw new NotAllowedError('Permission check failed');
    }
  }

  async isRoadmapAdmin(
    caller: PermissionCaller,
    username: string,
  ): Promise<boolean> {
    return this.checkPermission(caller, username, roadmapAdminPermission);
  }

  async canCreateFeature(
    caller: PermissionCaller,
    username: string,
  ): Promise<boolean> {
    // Without the permission framework, any authenticated user can suggest
    // features, while the adminUsers list only gates admin actions.
    if (!this.options.permissions) {
      return true;
    }
    return this.checkPermission(caller, username, roadmapCreatePermission);
  }
}
