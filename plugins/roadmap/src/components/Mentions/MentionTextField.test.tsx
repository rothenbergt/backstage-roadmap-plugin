import { useState } from 'react';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TestApiProvider, renderInTestApp } from '@backstage/test-utils';
import { catalogApiRef } from '@backstage/plugin-catalog-react';
import { MentionTextField } from './MentionTextField';

const user = (name: string) => ({
  apiVersion: 'backstage.io/v1alpha1',
  kind: 'User',
  metadata: { name, namespace: 'default' },
});

const catalogApi = { queryEntities: jest.fn() };
const onKeyDownOutside = jest.fn();

const Field = ({ maxLength }: { maxLength?: number }) => {
  const [value, setValue] = useState('');
  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div onKeyDown={event => onKeyDownOutside(event.key)}>
      <MentionTextField
        id="comment"
        label="Comment"
        value={value}
        onChange={setValue}
        maxLength={maxLength}
      />
    </div>
  );
};

const renderField = (maxLength?: number) =>
  renderInTestApp(
    <TestApiProvider apis={[[catalogApiRef, catalogApi]]}>
      <QueryClientProvider client={new QueryClient()}>
        <Field maxLength={maxLength} />
      </QueryClientProvider>
    </TestApiProvider>,
  );

describe('MentionTextField', () => {
  beforeEach(() => {
    onKeyDownOutside.mockReset();
    catalogApi.queryEntities.mockReset().mockResolvedValue({
      items: [user('j.lestein'), user('josie')],
      totalItems: 2,
      pageInfo: {},
    });
  });

  it('searches the catalog while typing and inserts the picked user', async () => {
    await renderField();
    const input = screen.getByLabelText('Comment');

    await userEvent.type(input, 'thanks @jos');
    const options = await screen.findAllByRole('option');

    expect(options).toHaveLength(2);
    expect(catalogApi.queryEntities).toHaveBeenLastCalledWith(
      expect.objectContaining({
        filter: { kind: 'User' },
        fullTextFilter: expect.objectContaining({ term: 'jos' }),
        limit: 8,
      }),
    );

    await userEvent.click(options[0]);

    expect(input).toHaveValue('thanks @user:default/j.lestein ');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('picks with the keyboard', async () => {
    await renderField();
    const input = screen.getByLabelText('Comment');

    await userEvent.type(input, '@');
    await screen.findAllByRole('option');
    await userEvent.keyboard('{ArrowDown}{Enter}');

    expect(input).toHaveValue('@user:default/josie ');
  });

  it('closes on Escape without closing whatever is around the field', async () => {
    await renderField();
    const input = screen.getByLabelText('Comment');

    await userEvent.type(input, '@jo');
    await screen.findAllByRole('option');
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onKeyDownOutside).not.toHaveBeenCalledWith('Escape');
    expect(input).toHaveValue('@jo');
  });

  it('does not treat an email address as a mention', async () => {
    await renderField();

    await userEvent.type(screen.getByLabelText('Comment'), 'jane@example');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('says so when nobody matches', async () => {
    catalogApi.queryEntities.mockResolvedValue({
      items: [],
      totalItems: 0,
      pageInfo: {},
    });
    await renderField();

    await userEvent.type(screen.getByLabelText('Comment'), '@zzz');

    expect(await screen.findByText('No matching users')).toBeInTheDocument();
  });

  it('says so when a mention would not fit', async () => {
    await renderField(10);
    const input = screen.getByLabelText('Comment');

    await userEvent.type(input, '@jos');
    await userEvent.click((await screen.findAllByRole('option'))[0]);

    expect(
      await screen.findByText('Not enough room for this mention'),
    ).toBeInTheDocument();
    expect(input).toHaveValue('@jos');
  });

  it('replaces the whole word when picking from the middle of it', async () => {
    await renderField();
    const input = screen.getByLabelText('Comment');

    await userEvent.type(input, 'hi @josie!{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    await userEvent.click((await screen.findAllByRole('option'))[1]);

    expect(input).toHaveValue('hi @user:default/josie !');
  });
});
