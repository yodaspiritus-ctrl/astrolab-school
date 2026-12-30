import { describe, expect, it } from 'vitest';
import {
  AMBIENT_CHORD_SECONDS,
  AMBIENT_CHORDS,
  AMBIENT_FADE_IN_SECONDS,
  AMBIENT_FADE_OUT_SECONDS,
  AMBIENT_MASTER_VOLUME,
  AMBIENT_SPARKLE_NOTES,
} from '../../src/audio/ambientMusic';

function pitchClass(frequency: number): number {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440));
  return ((midi % 12) + 12) % 12;
}

// D major: D E F# G A B C#.
const D_MAJOR_PITCH_CLASSES = new Set([1, 2, 4, 6, 7, 9, 11]);

describe('generative ambient soundtrack definitions', () => {
  it('uses four slow diatonic pad chords with ascending voices', () => {
    expect(AMBIENT_CHORDS.map((chord) => chord.name)).toEqual([
      'Dmaj9',
      'Bm(add9)',
      'Gmaj7',
      'Asus2',
    ]);
    for (const chord of AMBIENT_CHORDS) {
      expect(chord.notes).toHaveLength(5);
      expect(chord.levels).toHaveLength(chord.notes.length);
      expect([...chord.notes]).toEqual([...chord.notes].sort((a, b) => a - b));
      for (const frequency of chord.notes) {
        expect(frequency).toBeGreaterThan(90);
        expect(frequency).toBeLessThan(600);
        expect(D_MAJOR_PITCH_CLASSES.has(pitchClass(frequency))).toBe(true);
      }
      for (const level of chord.levels) {
        expect(level).toBeGreaterThan(0);
        expect(level).toBeLessThanOrEqual(0.06);
      }
    }
  });

  it('uses sparse high bells in the D major pentatonic scale', () => {
    expect(AMBIENT_SPARKLE_NOTES).toHaveLength(6);
    expect([...AMBIENT_SPARKLE_NOTES]).toEqual(
      [...AMBIENT_SPARKLE_NOTES].sort((a, b) => a - b),
    );
    const pentatonic = new Set([2, 4, 6, 9, 11]);
    for (const frequency of AMBIENT_SPARKLE_NOTES) {
      expect(frequency).toBeGreaterThanOrEqual(587);
      expect(pentatonic.has(pitchClass(frequency))).toBe(true);
    }
  });

  it('is tuned to stay quiet and unhurried', () => {
    expect(AMBIENT_CHORD_SECONDS).toBeGreaterThanOrEqual(18);
    expect(AMBIENT_FADE_IN_SECONDS).toBeGreaterThanOrEqual(2);
    expect(AMBIENT_FADE_OUT_SECONDS).toBeGreaterThanOrEqual(0.8);
    expect(AMBIENT_MASTER_VOLUME).toBeLessThanOrEqual(0.6);
  });
});
