import {
  copyMidiPath,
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

  test('copyMidiPath writes the path to the clipboard', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText } });
    await expect(copyMidiPath('/Users/me/Music/a.mid')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('/Users/me/Music/a.mid');
    await expect(copyMidiPath('')).resolves.toBe(false);
  });
});
