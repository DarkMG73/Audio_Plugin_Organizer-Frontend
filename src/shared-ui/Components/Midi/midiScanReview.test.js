import {
  folderLabelFromPath,
  groupFilesByFolder,
  parentDirFromPath,
} from './midiScanReview';

describe('midiScanReview', () => {
  test('turns a long path into a short parent-folder label', () => {
    expect(folderLabelFromPath('/Users/me/Music/MIDI Packs/House')).toBe(
      'Music / MIDI Packs / House',
    );
    expect(folderLabelFromPath('/Users/me/Documents')).toBe('Documents');
    expect(parentDirFromPath('/Users/me/Music/hook.mid')).toBe(
      '/Users/me/Music',
    );
  });

  test('groups files by parent folder without using the full path as the label', () => {
    const groups = groupFilesByFolder([
      {
        name: 'Hook',
        fileName: 'hook.mid',
        path: '/Users/me/Music/MIDI Packs/hook.mid',
      },
      {
        name: 'Fill',
        fileName: 'fill.mid',
        path: '/Users/me/Music/MIDI Packs/fill.mid',
      },
      {
        name: 'Verse',
        fileName: 'verse.mid',
        path: '/Users/me/Documents/verse.mid',
      },
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].folderLabel).toBe('Music / MIDI Packs');
    expect(groups[0].files.map((file) => file.name)).toEqual(['Hook', 'Fill']);
    expect(groups[1].folderLabel).toBe('Documents');
  });
});
