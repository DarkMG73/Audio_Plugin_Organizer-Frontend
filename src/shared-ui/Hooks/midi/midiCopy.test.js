import { midiFilesFromSelection, midiFilesToCopy } from './midiCopy';

describe('midiFilesToCopy', () => {
  const items = [
    {
      id: 'a',
      usages: [{ kind: 'used', songName: 'Sunset' }],
    },
    {
      id: 'b',
      usages: [{ kind: 'considering', songName: 'Sunset' }],
    },
    {
      id: 'c',
      missing: true,
      usages: [{ kind: 'used', songName: 'Sunset' }],
    },
    {
      id: 'd',
      usages: [{ kind: 'used', songName: 'Other' }],
    },
  ];

  test('prefers an explicit selection over song usages', () => {
    expect(midiFilesToCopy(items, new Set(['d']), 'Sunset')).toEqual(['d']);
  });

  test('assigns only checked files that are still on disk', () => {
    expect(midiFilesFromSelection(items, new Set(['a', 'c', 'd']))).toEqual([
      'a',
      'd',
    ]);
    expect(midiFilesFromSelection(items, new Set())).toEqual([]);
  });

  test('copies considering and used files for the current song', () => {
    expect(midiFilesToCopy(items, new Set(), 'Sunset')).toEqual(['a', 'b']);
  });

  test('skips missing files and empty songs', () => {
    expect(midiFilesToCopy(items, new Set(['c']), 'Sunset')).toEqual([]);
    expect(midiFilesToCopy(items, new Set(['a', 'c']), 'Sunset')).toEqual(['a']);
    expect(midiFilesToCopy(items, new Set(), '')).toEqual([]);
  });
});
