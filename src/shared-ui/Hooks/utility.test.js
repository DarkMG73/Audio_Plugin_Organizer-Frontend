import {
  compareAppVersions,
  datetimeLocalToUtcIso,
  escapeHtml,
  formatReleaseDateDisplay,
  hasValidReleaseDate,
  isNewerAppVersion,
  releaseDateHasArrived,
  utcIsoToDatetimeLocal,
} from './utility';

describe('compareAppVersions', () => {
  test('orders dotted numeric versions by segment', () => {
    expect(compareAppVersions('0.9.10', '0.9.9')).toBe(1);
    expect(compareAppVersions('0.9.9', '0.9.10')).toBe(-1);
    expect(compareAppVersions('0.10.0', '0.9.7')).toBe(1);
    expect(compareAppVersions('0.9.7', '0.9.7')).toBe(0);
    expect(compareAppVersions('1.0.0', '0.9.7')).toBe(1);
  });

  test('treats a missing or v-prefixed value as a number', () => {
    expect(isNewerAppVersion('0.9.8', '')).toBe(true);
    expect(isNewerAppVersion('v0.9.8', '0.9.7')).toBe(true);
    expect(isNewerAppVersion('0.9.7', '0.9.7')).toBe(false);
  });
});

describe('release dates', () => {
  test('accepts parseable dates and treats missing dates as live', () => {
    expect(hasValidReleaseDate('11/13/2026')).toBe(true);
    expect(hasValidReleaseDate('')).toBe(false);
    expect(releaseDateHasArrived('')).toBe(true);
    expect(releaseDateHasArrived('1/1/2000')).toBe(true);
    expect(releaseDateHasArrived('1/1/2999')).toBe(false);
  });
});

describe('escapeHtml', () => {
  test('encodes markup characters instead of echoing them', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)">')).toBe(
      '&lt;img src&#x3D;x onerror&#x3D;&quot;alert(1)&quot;&gt;',
    );
    expect(escapeHtml('a & b')).toBe('a &amp; b');
  });
});

describe('formatReleaseDateDisplay', () => {
  test('formats ISO timestamps instead of echoing them', () => {
    const iso = '2026-12-19T21:40:00.000Z';
    const formatted = formatReleaseDateDisplay(iso);
    expect(formatted).not.toBe(iso);
    expect(formatted).not.toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(formatted).toMatch(/2026/);
  });

  test('returns a legacy Mongo date string unchanged', () => {
    expect(formatReleaseDateDisplay('12/19/2026 21:40')).toBe(
      '12/19/2026 21:40',
    );
  });

  test('empty and null become an empty string', () => {
    expect(formatReleaseDateDisplay('')).toBe('');
    expect(formatReleaseDateDisplay(null)).toBe('');
  });
});

describe('datetimeLocalToUtcIso', () => {
  test('encodes local wall time with the Date parts constructor', () => {
    const local = '2026-12-19T21:40';
    const iso = datetimeLocalToUtcIso(local);
    expect(iso).toBe(new Date(2026, 11, 19, 21, 40).toISOString());
    expect(utcIsoToDatetimeLocal(iso)).toBe(local);
  });

  test('utcIsoToDatetimeLocal returns empty for a legacy date', () => {
    expect(utcIsoToDatetimeLocal('12/19/2026 21:40')).toBe('');
  });
});
