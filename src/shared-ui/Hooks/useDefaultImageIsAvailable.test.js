import useDefaultImageIsAvailable from './useDefaultImageIsAvailable';

describe('useDefaultImageIsAvailable', () => {
  test('returns false when functions are missing', () => {
    const pick = useDefaultImageIsAvailable();
    expect(pick(undefined, {})).toBe(false);
    expect(pick(null, {})).toBe(false);
    expect(pick([], {})).toBe(false);
  });

  test('returns a matching default image src', () => {
    const pick = useDefaultImageIsAvailable();
    const images = { eq: [{ src: 'eq.jpg' }] };
    expect(pick(['EQ'], images)).toBe('eq.jpg');
    expect(pick('EQ', images)).toBe('eq.jpg');
  });

  test('returns false when no default image matches', () => {
    const pick = useDefaultImageIsAvailable();
    expect(pick(['Mystery'], {})).toBe(false);
    expect(pick(['EQ'], undefined)).toBe(false);
  });
});
