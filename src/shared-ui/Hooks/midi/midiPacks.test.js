import {
  isIgnoredPackFolder,
  isSystemPackFolder,
  libraryPackFolderNames,
  packsFromFilePath,
  packsOfMidiRow,
  parsePackIgnoreRules,
} from './midiPacks';

describe('midiPacks', () => {
  test('nested MIDI path yields every non-system ancestor as a pack', () => {
    expect(
      packsFromFilePath(
        '/Users/tester/Music/Niko Emotions/Cmin/House/120bpm/file.mid',
      ),
    ).toEqual(['Niko Emotions', 'Cmin', 'House', '120bpm']);
  });

  test('skips Documents, Desktop, Music, Users, and the username', () => {
    expect(packsFromFilePath('/Users/me/Documents/file.mid')).toEqual([]);
    expect(packsFromFilePath('/Users/me/Desktop/file.mid')).toEqual([]);
    expect(
      packsFromFilePath('/Users/me/Documents/MIDI Packs/file.mid'),
    ).toEqual(['MIDI Packs']);
    expect(isSystemPackFolder('Documents')).toBe(true);
    expect(isSystemPackFolder('Desktop')).toBe(true);
    expect(isSystemPackFolder('me', 'Users')).toBe(true);
  });

  test('skips tmp/var so a pack folder under /tmp still counts', () => {
    expect(packsFromFilePath('/tmp/Trap Pack/Am_90bpm_Guitar_trap.mid')).toEqual(
      ['Trap Pack'],
    );
  });

  test('packsOfMidiRow unions path ancestors with a non-system pack field', () => {
    expect(
      packsOfMidiRow({
        path: '/Users/me/Music/Niko Emotions/Cmin/House/120bpm/hook.mid',
        pack: '120bpm',
      }),
    ).toEqual(['Niko Emotions', 'Cmin', 'House', '120bpm']);
    expect(
      packsOfMidiRow({
        path: '/Users/me/Music/orphan.mid',
        pack: 'Imported Pack',
      }),
    ).toEqual(['Imported Pack']);
    expect(
      packsOfMidiRow({
        path: '/Users/me/Documents/file.mid',
        pack: 'Documents',
      }),
    ).toEqual([]);
  });

  test('user extra names are not packs and allowed system names are', () => {
    const rules = parsePackIgnoreRules({
      extra: ['House', 'MIDI'],
      allowed: ['Music', 'Documents'],
    });
    expect(isIgnoredPackFolder('House', '', rules)).toBe(true);
    expect(isIgnoredPackFolder('Music', '', rules)).toBe(false);
    expect(
      packsFromFilePath(
        '/Users/tester/Music/Niko Emotions/Cmin/House/120bpm/file.mid',
        rules,
      ),
    ).toEqual(['Music', 'Niko Emotions', 'Cmin', '120bpm']);
    expect(
      libraryPackFolderNames(
        [
          {
            path: '/Users/tester/Music/Niko Emotions/Cmin/House/120bpm/file.mid',
          },
        ],
        rules,
      ),
    ).toEqual(['120bpm', 'Cmin', 'House', 'Niko Emotions']);
  });
});
