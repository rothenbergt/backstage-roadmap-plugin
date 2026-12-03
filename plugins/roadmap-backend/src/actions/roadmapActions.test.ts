import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import { actionsRegistryServiceMock } from '@backstage/backend-test-utils/alpha';
import { ConfigReader } from '@backstage/config';
import { AuthorizeResult } from '@backstage/plugin-permission-common';
import {
  Feature,
  FeatureStatus,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import { getBoardConfigResponse, getMergedBoardColumns } from '../boardConfig';
import { RouterOptions } from '../routes/router';
import { RoadmapDatasource } from '../types';
import { registerRoadmapActions } from './roadmapActions';

const feature = (overrides: Partial<Feature> = {}): Feature => ({
  id: '1',
  title: 'Dark mode',
  description: 'Please add it',
  status: FeatureStatus.Suggested,
  votes: 2,
  author: 'user:default/testuser',
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  ...overrides,
});

function createMockDb(): jest.Mocked<RoadmapDatasource> {
  return {
    addFeature: jest.fn(),
    getAllFeatures: jest.fn().mockResolvedValue([]),
    getFeatureById: jest.fn(),
    updateFeatureStatus: jest.fn(),
    addComment: jest.fn(),
    getCommentsByFeatureId: jest.fn(),
    toggleVote: jest.fn(),
    getVoteCount: jest.fn(),
    getVoteCounts: jest.fn(),
    hasVoted: jest.fn(),
    hasVotedBatch: jest.fn(),
  };
}

function setup(overrides?: Partial<RouterOptions>) {
  const config = new ConfigReader({
    roadmap: { adminUsers: ['user:default/admin'] },
  });
  const db = createMockDb();
  const actionsRegistry = actionsRegistryServiceMock();
  registerRoadmapActions(actionsRegistry, {
    logger: mockServices.logger.mock(),
    config,
    db,
    httpAuth: mockServices.httpAuth.mock(),
    userInfo: mockServices.userInfo({
      userEntityRef: 'user:default/testuser',
    }),
    permissions: mockServices.permissions.mock(),
    cache: mockServices.cache.mock(),
    datasource: 'database',
    boardColumns: getMergedBoardColumns(config),
    boardConfigResponse: getBoardConfigResponse(config, 'database'),
    ...overrides,
  });
  return { actionsRegistry, db };
}

describe('registerRoadmapActions', () => {
  it('registers the actions with their attributes', async () => {
    const { actionsRegistry } = setup();

    const { actions } = await actionsRegistry.list();

    expect(actions.map(action => [action.name, action.attributes])).toEqual([
      [
        'list-features',
        { readOnly: true, destructive: false, idempotent: true },
      ],
      ['get-feature', { readOnly: true, destructive: false, idempotent: true }],
      [
        'suggest-feature',
        { readOnly: false, destructive: false, idempotent: false },
      ],
    ]);
  });

  describe('list-features', () => {
    it('lists the features on the board', async () => {
      const { actionsRegistry, db } = setup();
      db.getAllFeatures.mockResolvedValue([
        feature(),
        feature({ id: '2', status: FeatureStatus.Planned }),
      ]);

      const { output } = await actionsRegistry.invoke({
        id: 'test:list-features',
        input: {},
      });

      expect(output).toEqual({
        features: [
          feature(),
          feature({ id: '2', status: FeatureStatus.Planned }),
        ],
      });
    });

    it('filters by status', async () => {
      const { actionsRegistry, db } = setup();
      db.getAllFeatures.mockResolvedValue([
        feature(),
        feature({ id: '2', status: FeatureStatus.Planned }),
      ]);

      const { output } = await actionsRegistry.invoke({
        id: 'test:list-features',
        input: { status: 'Planned' },
      });

      expect(output).toEqual({
        features: [feature({ id: '2', status: FeatureStatus.Planned })],
      });
    });

    it('rejects an unknown status', async () => {
      const { actionsRegistry } = setup();

      await expect(
        actionsRegistry.invoke({
          id: 'test:list-features',
          input: { status: 'Shipped' },
        }),
      ).rejects.toThrow('Invalid input');
    });
  });

  describe('get-feature', () => {
    it('returns the feature with its comments', async () => {
      const { actionsRegistry, db } = setup();
      db.getFeatureById.mockResolvedValue(feature());
      db.getCommentsByFeatureId.mockResolvedValue([
        {
          id: 'c1',
          featureId: '1',
          author: 'user:default/jane',
          text: 'Yes please',
          createdAt: '2024-01-02T00:00:00.000Z',
          updatedAt: '2024-01-02T00:00:00.000Z',
        },
      ]);

      const { output } = await actionsRegistry.invoke({
        id: 'test:get-feature',
        input: { id: '1' },
      });

      expect(db.getFeatureById).toHaveBeenCalledWith('1');
      expect(output).toEqual({
        feature: feature(),
        comments: [
          {
            id: 'c1',
            author: 'user:default/jane',
            text: 'Yes please',
            createdAt: '2024-01-02T00:00:00.000Z',
            updatedAt: '2024-01-02T00:00:00.000Z',
          },
        ],
      });
    });
  });

  describe('suggest-feature', () => {
    const input = {
      title: 'Dark mode',
      description: 'Please add it @user:default/jane',
    };
    const credentials = mockCredentials.user('user:default/testuser');

    it('creates the feature as the calling user and tells everyone', async () => {
      const permissions = mockServices.permissions.mock();
      permissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.ALLOW },
      ]);
      const notifications = { send: jest.fn().mockResolvedValue(undefined) };
      const events = mockServices.events.mock();
      events.publish.mockResolvedValue(undefined);
      const catalog = {
        getEntitiesByRefs: jest.fn().mockResolvedValue({ items: [{}] }),
      };
      const { actionsRegistry, db } = setup({
        permissions,
        notifications,
        events,
        catalog: catalog as unknown as RouterOptions['catalog'],
      });
      const created = feature({ description: input.description });
      db.addFeature.mockResolvedValue(created);

      const { output } = await actionsRegistry.invoke({
        id: 'test:suggest-feature',
        input,
        credentials,
      });

      expect(output).toEqual({ feature: created });
      expect(permissions.authorize).toHaveBeenCalledWith(
        [{ permission: expect.objectContaining({ name: 'roadmap.create' }) }],
        { credentials },
      );
      expect(db.addFeature).toHaveBeenCalledWith({
        ...input,
        author: 'user:default/testuser',
      });
      expect(events.publish).toHaveBeenCalledWith(
        expect.objectContaining({
          eventPayload: expect.objectContaining({ feature: created }),
        }),
      );
      // The mention lookup is fire-and-forget, so let it settle.
      await new Promise(resolve => setImmediate(resolve));
      expect(catalog.getEntitiesByRefs).toHaveBeenCalledWith(
        expect.objectContaining({ entityRefs: ['user:default/jane'] }),
        { credentials },
      );
      const topics = notifications.send.mock.calls.map(
        ([notification]) => notification.payload.topic,
      );
      expect(topics).toEqual(['new-features', 'mentions']);
    });

    it('is refused when the user may not create features', async () => {
      const permissions = mockServices.permissions.mock();
      permissions.authorize.mockResolvedValue([
        { result: AuthorizeResult.DENY },
      ]);
      const { actionsRegistry, db } = setup({ permissions });

      await expect(
        actionsRegistry.invoke({
          id: 'test:suggest-feature',
          input,
          credentials,
        }),
      ).rejects.toThrow('User does not have permission to create features');
      expect(db.addFeature).not.toHaveBeenCalled();
    });
  });
});
