import {
  findUserMentions,
  formatUserMention,
  humanizeUserMentions,
  replaceUserMentions,
} from './index';

describe('user mentions', () => {
  it('finds mentions once each, in order, lowercased', () => {
    expect(
      findUserMentions(
        'cc @user:default/jane.doe and (@User:Team-A/Bob), also @user:default/jane.doe',
      ),
    ).toEqual(['user:default/jane.doe', 'user:team-a/bob']);
  });

  it('leaves trailing punctuation out of the ref', () => {
    expect(findUserMentions('thanks @user:default/jane. Great idea')).toEqual([
      'user:default/jane',
    ]);
  });

  it('ignores emails, other kinds and mentions quoted in backticks', () => {
    expect(
      findUserMentions(
        'jane@user:default/jane @group:default/team `@user:default/jane` @jane',
      ),
    ).toEqual([]);
  });

  it('replaces mentions and keeps the text around them', () => {
    expect(
      replaceUserMentions('hi @user:default/jane!', ref => `<${ref}>`),
    ).toBe('hi <user:default/jane>!');
  });

  it('formats a mention from an entity ref', () => {
    expect(formatUserMention('User:default/Jane')).toBe('@user:default/jane');
  });

  it('skips mentions inside code', () => {
    const text = [
      '@user:default/jane see `owner: @user:default/bob` and',
      '```',
      'owner: @user:default/carol',
      '```',
    ].join('\n');
    expect(findUserMentions(text)).toEqual(['user:default/jane']);
    expect(replaceUserMentions(text, () => 'X')).toBe(
      text.replace('@user:default/jane', 'X'),
    );
  });

  it('shortens mentions for plain text', () => {
    expect(humanizeUserMentions('ask @user:default/jane.doe first')).toBe(
      'ask @jane.doe first',
    );
  });
});
