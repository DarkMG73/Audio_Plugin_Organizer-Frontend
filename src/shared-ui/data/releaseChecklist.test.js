import softwareReleaseChecklist from './releaseChecklist.json';

describe('releaseChecklist.json', () => {
  test('documents five-file static upload and landing-page hrefs', () => {
    const text = softwareReleaseChecklist.prePush
      .map((item) => (typeof item === 'string' ? item : item.text))
      .join(' ');
    expect(text).toMatch(/write-manifest/);
    expect(text).toMatch(/five files/);
    expect(text).toMatch(/Media Library/);
    expect(text).toMatch(/AudioPluginOrganizer-mac-arm64\.dmg/);
    expect(text).toMatch(/AudioPluginOrganizer-mac-x64\.dmg/);
    expect(text).toMatch(/latest\.json/);
    expect(text).toMatch(/landing-page/);
    expect(text).toMatch(/stable mac-\*/);
  });
});
