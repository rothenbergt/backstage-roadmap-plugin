import { mockServices } from '@backstage/backend-test-utils';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { NotificationService } from '@backstage/plugin-notifications-node';
import {
  Feature,
  FeatureStatus,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import { RoadmapNotificationService } from './RoadmapNotificationService';

const feature: Feature = {
  id: '42',
  title: 'Dark mode',
  description: 'Please add dark mode',
  status: FeatureStatus.Planned,
  votes: 3,
  author: 'user:default/alice',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
};

describe('RoadmapNotificationService', () => {
  let send: jest.Mock;
  let notifications: NotificationService;
  const logger = mockServices.logger.mock();

  const makeService = (adminUsers: string[] = []) =>
    new RoadmapNotificationService(notifications, logger, adminUsers);

  beforeEach(() => {
    send = jest.fn().mockResolvedValue(undefined);
    notifications = { send } as unknown as NotificationService;
  });

  describe('notifyFeatureCreated', () => {
    it('notifies admins, excluding the author', async () => {
      const service = makeService([
        'user:default/admin1',
        'user:default/alice',
      ]);
      await service.notifyFeatureCreated(feature, 'user:default/alice');
      expect(send).toHaveBeenCalledTimes(1);
      expect(send).toHaveBeenCalledWith({
        recipients: { type: 'entity', entityRef: ['user:default/admin1'] },
        payload: expect.objectContaining({
          title: 'New roadmap suggestion: Dark mode',
          link: '/roadmap?feature=42',
          topic: 'new-features',
        }),
      });
    });

    it('skips when no admin recipients are configured', async () => {
      await makeService([]).notifyFeatureCreated(feature, 'user:default/alice');
      expect(send).not.toHaveBeenCalled();
    });

    it('skips when the author is the only admin', async () => {
      await makeService(['user:default/alice']).notifyFeatureCreated(
        feature,
        'user:default/alice',
      );
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe('notifyStatusChanged', () => {
    it('notifies the feature author with the status transition', () => {
      makeService().notifyStatusChanged(
        feature,
        FeatureStatus.Suggested,
        'user:default/admin1',
      );
      expect(send).toHaveBeenCalledWith({
        recipients: { type: 'entity', entityRef: 'user:default/alice' },
        payload: expect.objectContaining({
          title: `Your roadmap suggestion moved to ${FeatureStatus.Planned}`,
          topic: 'status-changes',
          scope: 'feature:42:status',
          link: '/roadmap?feature=42',
        }),
      });
    });

    it('does not notify authors about their own changes', () => {
      makeService().notifyStatusChanged(
        feature,
        FeatureStatus.Suggested,
        'user:default/alice',
      );
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe('notifyCommentAdded', () => {
    it('notifies the feature author about new comments', async () => {
      await makeService().notifyCommentAdded(feature, 'user:default/bob');
      expect(send).toHaveBeenCalledWith({
        recipients: { type: 'entity', entityRef: 'user:default/alice' },
        payload: expect.objectContaining({
          title: 'New comment on "Dark mode"',
          topic: 'comments',
          scope: 'feature:42:comments',
        }),
      });
    });

    it('does not notify authors about their own comments', async () => {
      await makeService().notifyCommentAdded(feature, 'user:default/alice');
      expect(send).not.toHaveBeenCalled();
    });
  });

  it('swallows send failures without throwing', async () => {
    send.mockRejectedValue(new Error('notifications backend unavailable'));
    await makeService().notifyCommentAdded(feature, 'user:default/bob');
    // Let the rejected promise settle; the failure is only logged.
    await new Promise(resolve => setImmediate(resolve));
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Failed to send roadmap notification'),
    );
  });

  describe('notifyMentioned', () => {
    it('notifies the mentioned users', async () => {
      await makeService().notifyMentioned(
        feature,
        ['user:default/bob', 'user:default/carol'],
        'user:default/dave',
        'comment',
      );
      expect(send).toHaveBeenCalledWith({
        recipients: {
          type: 'entity',
          entityRef: ['user:default/bob', 'user:default/carol'],
        },
        payload: expect.objectContaining({
          title: 'dave mentioned you on "Dark mode"',
          link: '/roadmap?feature=42',
          topic: 'mentions',
          scope: 'feature:42:mentions',
        }),
      });
    });

    it('uses the display name from the catalog', async () => {
      const catalog = {
        getEntityByRef: jest.fn().mockResolvedValue({
          spec: { profile: { displayName: 'Dave Lee' } },
        }),
      } as unknown as CatalogService;
      const service = new RoadmapNotificationService(
        notifications,
        logger,
        [],
        catalog,
        mockServices.auth(),
      );
      await service.notifyMentioned(
        feature,
        ['user:default/bob'],
        'user:default/dave',
        'comment',
      );
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            title: 'Dave Lee mentioned you on "Dark mode"',
          }),
        }),
      );
    });

    it('falls back to the username when the catalog lookup fails', async () => {
      const catalog = {
        getEntityByRef: jest.fn().mockRejectedValue(new Error('down')),
      } as unknown as CatalogService;
      const service = new RoadmapNotificationService(
        notifications,
        logger,
        [],
        catalog,
        mockServices.auth(),
      );
      await service.notifyMentioned(
        feature,
        ['user:default/bob'],
        'user:default/dave',
        'comment',
      );
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          payload: expect.objectContaining({
            title: 'dave mentioned you on "Dark mode"',
          }),
        }),
      );
    });

    it('skips when nobody is mentioned', async () => {
      await makeService().notifyMentioned(
        feature,
        [],
        'user:default/dave',
        'description',
      );
      expect(send).not.toHaveBeenCalled();
    });
  });
});
