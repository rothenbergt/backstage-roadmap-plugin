import {
  coreServices,
  createBackendPlugin,
} from '@backstage/backend-plugin-api';
import { actionsRegistryServiceRef } from '@backstage/backend-plugin-api/alpha';
import { catalogServiceRef } from '@backstage/plugin-catalog-node';
import { notificationService } from '@backstage/plugin-notifications-node';
import { eventsServiceRef } from '@backstage/plugin-events-node';
import { signalsServiceRef } from '@backstage/plugin-signals-node';
import { roadmapPermissions } from '@rothenbergt/backstage-plugin-roadmap-common';
import { createRouter, RouterOptions } from './routes';
import { registerRoadmapActions } from './actions/roadmapActions';
import { RoadmapDatasource } from './types';
import { RoadmapDatabaseClient } from './database/RoadmapDatabaseClient';
import { RoadmapGitlabClient } from './gitlab';
import { getDatasource, getGitlabConfig, isPermissionEnabled } from './config';
import { getBoardConfigResponse, getMergedBoardColumns } from './boardConfig';

/**
 * Backend plugin for the Roadmap feature.
 *
 * Provides endpoints for managing roadmap features, comments, and votes.
 *
 * @public
 */
export const roadmapPlugin = createBackendPlugin({
  pluginId: 'roadmap',
  register(env) {
    env.registerInit({
      deps: {
        httpRouter: coreServices.httpRouter,
        logger: coreServices.logger,
        config: coreServices.rootConfig,
        database: coreServices.database,
        userInfo: coreServices.userInfo,
        httpAuth: coreServices.httpAuth,
        auth: coreServices.auth,
        permissions: coreServices.permissions,
        permissionsRegistry: coreServices.permissionsRegistry,
        cache: coreServices.cache,
        notifications: notificationService,
        events: eventsServiceRef,
        signals: signalsServiceRef,
        catalog: catalogServiceRef,
        actionsRegistry: actionsRegistryServiceRef,
      },
      async init({
        httpRouter,
        logger,
        config,
        database,
        userInfo,
        httpAuth,
        auth,
        permissions,
        permissionsRegistry,
        cache,
        notifications,
        events,
        signals,
        catalog,
        actionsRegistry,
      }) {
        permissionsRegistry.addPermissions(roadmapPermissions);

        const datasource = getDatasource(config);
        const permissionEnabled = isPermissionEnabled(config);
        const boardColumns = getMergedBoardColumns(config);
        const boardConfigResponse = getBoardConfigResponse(config, datasource);

        let db: RoadmapDatasource;
        if (datasource === 'database') {
          db = await RoadmapDatabaseClient.create({
            database,
            logger,
          });
        } else {
          db = RoadmapGitlabClient.create({
            gitlab: getGitlabConfig(config),
            logger,
            cache,
          });
        }

        if (!permissionEnabled) {
          logger.warn(
            'Permissions are disabled. Using configArray for admin users.',
          );
        }

        const routerOptions: RouterOptions = {
          logger,
          config,
          db,
          userInfo,
          httpAuth,
          auth,
          permissions: permissionEnabled ? permissions : undefined,
          cache,
          datasource,
          boardColumns,
          boardConfigResponse,
          notifications,
          events,
          signals,
          catalog,
        };

        httpRouter.use(await createRouter(routerOptions));
        registerRoadmapActions(actionsRegistry, routerOptions);
        httpRouter.addAuthPolicy({
          path: '/health',
          allow: 'unauthenticated',
        });
      },
    });
  },
});
