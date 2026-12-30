import { describe, expect, it } from 'vitest';
import { expandToVertices, withNeighbors } from '../src/map/trackAppearance';

describe('expandToVertices', () => {
  it('gives two vertices to both ends and four to the other points', () => {
    expect(expandToVertices([0, 5, 9])).toEqual([0, 0, 5, 5, 5, 5, 9, 9]);
  });
});

describe('withNeighbors', () => {
  it('gives each value with the previous and the next one', () => {
    expect(withNeighbors([1, 2, 4])).toEqual([
      [1, 1, 2],
      [1, 2, 4],
      [2, 4, 4],
    ]);
  });
});
