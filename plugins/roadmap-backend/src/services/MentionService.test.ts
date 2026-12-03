import { mockCredentials, mockServices } from '@backstage/backend-test-utils';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { MentionService } from './MentionService';

describe('MentionService', () => {
  const logger = mockServices.logger.mock();
  const credentials = mockCredentials.user();
  const getEntitiesByRefs = jest.fn();
  const service = new MentionService(logger, {
    getEntitiesByRefs,
  } as unknown as CatalogService);

  it('keeps only users the catalog knows, never the author', async () => {
    getEntitiesByRefs.mockResolvedValue({ items: [{ kind: 'User' }, null] });

    await expect(
      service.usersToNotify(
        '@user:default/bob @user:default/ghost @user:default/me',
        'user:default/me',
        credentials,
      ),
    ).resolves.toEqual(['user:default/bob']);
    expect(getEntitiesByRefs).toHaveBeenCalledWith(
      {
        entityRefs: ['user:default/bob', 'user:default/ghost'],
        fields: ['kind'],
      },
      { credentials },
    );
  });

  it('notifies nobody when the catalog cannot be asked', async () => {
    getEntitiesByRefs.mockRejectedValue(new Error('catalog down'));

    await expect(
      service.usersToNotify(
        '@user:default/bob',
        'user:default/me',
        credentials,
      ),
    ).resolves.toEqual([]);
  });

  it('caps how many users one text can notify', async () => {
    getEntitiesByRefs.mockImplementation(async ({ entityRefs }) => ({
      items: entityRefs.map(() => ({ kind: 'User' })),
    }));
    const text = Array.from({ length: 12 }, (_, i) => `@user:default/u${i}`);

    await expect(
      service.usersToNotify(text.join(' '), 'user:default/me', credentials),
    ).resolves.toHaveLength(10);
  });
});
