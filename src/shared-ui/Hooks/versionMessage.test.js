import {
  VERSION_TOKEN,
  resolveMessageTemplate,
  toMessageTemplate,
} from './versionMessage';

describe('version message templates', () => {
  test('replaces a matching version with {version}', () => {
    expect(
      toMessageTemplate('New desktop version 0.9.9 is ready', ['0.9.9']),
    ).toBe('New desktop version {version} is ready');
  });

  test('keeps an existing {version} token', () => {
    expect(
      toMessageTemplate('Please install {version} today', ['0.9.10']),
    ).toBe('Please install {version} today');
  });

  test('normalizes mixed-case {Version} tokens', () => {
    expect(toMessageTemplate('Go {Version}', ['1.0.0'])).toBe(
      'Go {version}',
    );
  });

  test('prefers the longer version when both appear as candidates', () => {
    expect(
      toMessageTemplate('Now on 0.9.10', ['0.9.1', '0.9.10']),
    ).toBe('Now on {version}');
  });

  test('does not treat 0.9.9 as a match inside 0.9.90', () => {
    expect(toMessageTemplate('0.9.90 and 1.2.3', ['0.9.9'])).toBe(
      '0.9.90 and 1.2.3',
    );
  });

  test('tokens a lone leftover dotted version such as 0.9.90', () => {
    expect(toMessageTemplate('Now on 0.9.90', ['0.9.9'])).toBe(
      'Now on {version}',
    );
  });

  test('leaves copy unchanged when no version is present', () => {
    expect(toMessageTemplate('live desktop msg', ['0.9.9'])).toBe(
      'live desktop msg',
    );
  });

  test('replaces a leftover version number even if it is not the live one', () => {
    expect(
      toMessageTemplate('New desktop version 0.9.9 is ready', ['0.9.10']),
    ).toBe('New desktop version {version} is ready');
  });

  test('leaves copy alone when two different version numbers are present', () => {
    expect(
      toMessageTemplate('Upgrade from 0.9.9 to 0.9.10', ['1.0.0']),
    ).toBe('Upgrade from 0.9.9 to 0.9.10');
  });

  test('resolves {version} with the typed number', () => {
    expect(
      resolveMessageTemplate('New desktop version {version} is ready', '0.9.10'),
    ).toBe('New desktop version 0.9.10 is ready');
  });

  test('resolve leaves copy alone when there is no token', () => {
    expect(resolveMessageTemplate('live desktop msg', '0.9.10')).toBe(
      'live desktop msg',
    );
  });

  test('empty inputs stay empty', () => {
    expect(toMessageTemplate('', ['0.9.9'])).toBe('');
    expect(resolveMessageTemplate('', '0.9.9')).toBe('');
    expect(VERSION_TOKEN).toBe('{version}');
  });
});
