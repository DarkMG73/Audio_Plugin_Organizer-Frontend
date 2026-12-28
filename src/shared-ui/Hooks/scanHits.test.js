import { classifyScanHits, prepareScanHits, scanRowId } from './scanHits';

describe('prepareScanHits', () => {
  test('skips WaveShell and flags Waves', () => {
    const result = prepareScanHits([
      { name: 'WaveShell-VST3', format: 'vst3' },
      { name: 'ValhallaRoom', format: 'vst3' },
    ]);
    expect(result.wavesDetected).toBe(true);
    expect(result.hits.map((hit) => hit.name)).toEqual(['ValhallaRoom']);
  });

  test('expands Soundtoys EffectRack', () => {
    const result = prepareScanHits([
      { name: 'EffectRack', format: 'component' },
    ]);
    expect(result.hits.some((hit) => hit.name === 'EchoBoy')).toBe(true);
    expect(result.hits.some((hit) => hit.name === 'EffectRack')).toBe(true);
  });

  test('drops formats the scanner does not accept', () => {
    const result = prepareScanHits([{ name: 'Odd', format: 'dll' }]);
    expect(result.hits).toEqual([]);
  });
});

describe('classifyScanHits', () => {
  const library = {
    a: {
      _id: 'a',
      name: 'FabFilter Pro-Q 3',
      masterLibraryID: 'proq3',
      bundleId: 'com.fabfilter.ProQ3',
    },
  };
  const master = {
    m: {
      _id: 'm',
      name: 'ValhallaRoom',
      masterLibraryID: 'valhallaroom',
    },
  };

  test('labels in-library, in-catalog, and unmatched hits', () => {
    const { rows, summary } = classifyScanHits({
      hits: [
        { name: 'Pro-Q 3', format: 'vst3', bundleId: 'com.fabfilter.ProQ3' },
        { name: 'ValhallaRoom', format: 'vst3' },
        { name: 'Mystery EQ', format: 'vst3' },
      ],
      libraryTools: library,
      masterTools: master,
    });
    expect(rows.map((row) => row.status)).toEqual([
      'inLibrary',
      'inCatalog',
      'new',
    ]);
    expect(summary).toEqual({
      newCount: 2,
      inLibraryCount: 1,
      inCatalogCount: 1,
      unmatchedCount: 1,
      ignoredCount: 0,
    });
  });

  test('ignored names are not counted as new', () => {
    const { summary, rows } = classifyScanHits({
      hits: [{ name: 'Mystery EQ', format: 'vst3' }],
      libraryTools: {},
      masterTools: {},
      ignoredPlugins: ['Mystery EQ'],
    });
    expect(rows[0].ignored).toBe(true);
    expect(summary.newCount).toBe(0);
    expect(summary.ignoredCount).toBe(1);
  });

  test('scanRowId is stable for the same hit', () => {
    const hit = { name: 'Room', path: '/tmp/Room.vst3', format: 'vst3' };
    expect(scanRowId(hit)).toBe(scanRowId(hit));
  });
});
