import { formatPreviewTime, layoutMidiRoll } from './midiNoteRoll';

describe('midiNoteRoll', () => {
  test('lays out pitched notes across time and pitch', () => {
    const layout = layoutMidiRoll(
      [
        { midi: 60, time: 0, duration: 0.5, isDrum: false },
        { midi: 72, time: 0.5, duration: 0.5, isDrum: false },
      ],
      1,
      { width: 100, height: 50 },
    );
    expect(layout.rects).toHaveLength(2);
    expect(layout.rects[0].x).toBe(0);
    expect(layout.rects[1].x).toBeCloseTo(50);
    expect(layout.rects[1].y).toBeLessThan(layout.rects[0].y);
  });

  test('formats preview time as m:ss', () => {
    expect(formatPreviewTime(0)).toBe('0:00');
    expect(formatPreviewTime(12.9)).toBe('0:12');
    expect(formatPreviewTime(75)).toBe('1:15');
  });
});
