import {
  calculWeight, coutEclat, getBuildIdFromUrl, maxChasseLevel,
  normalizeString, ratioWeightByLevel, truncate2
} from './utils';

describe('item utilities', () => {
  it('uses the correct shard bracket at each boundary', () => {
    expect(maxChasseLevel(35)).toBe(1);
    expect(maxChasseLevel(36)).toBe(2);
    expect(maxChasseLevel(215)).toBe(10);
    expect(maxChasseLevel(216)).toBe(11);
    expect(ratioWeightByLevel(35)).not.toBe(ratioWeightByLevel(36));
    expect(calculWeight(10, 25, 36)).toBe(Math.trunc(ratioWeightByLevel(36) * 10 + 25));
  });

  it('truncates negative values towards zero', () => {
    expect(truncate2(1.239)).toBe(1.23);
    expect(truncate2(-1.239)).toBe(-1.23);
  });

  it('normalizes accents, apostrophes, whitespace and case for search', () => {
    expect(normalizeString('  Épée   d’âme @  ')).toBe("epee d'ame a");
  });

  it('returns the cumulative shard cost and rejects unsupported levels', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(coutEclat))
      .toEqual([1, 3, 7, 15, 31, 63, 127, 319, 895, 3199, 12415]);
    expect(coutEclat(0)).toBe(0);
    expect(coutEclat(12)).toBe(0);
  });

  it('extracts the build id only from a Gearfu URL', () => {
    expect(getBuildIdFromUrl('/Gearfu/build-123/items')).toBe('build-123');
    expect(getBuildIdFromUrl('/other/build-123')).toBe('no-build');
  });
});
