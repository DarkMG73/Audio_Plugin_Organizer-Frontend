import {
  foldersFromStored,
  nextLocationKey,
} from './midiIpc';

describe('midiIpc helpers', () => {
  test('foldersFromStored keeps only non-empty string paths', () => {
    expect(
      foldersFromStored({
        folders: {
          'location-1': '/Users/me/Music',
          skip: '',
          also: 12,
        },
      }),
    ).toEqual({ 'location-1': '/Users/me/Music' });
    expect(foldersFromStored(null)).toEqual({});
  });

  test('nextLocationKey fills the next unused location slot', () => {
    expect(nextLocationKey({})).toBe('location-1');
    expect(nextLocationKey({ 'location-1': '/a' })).toBe('location-2');
    expect(nextLocationKey({ 'location-2': '/a' })).toBe('location-3');
  });
});
