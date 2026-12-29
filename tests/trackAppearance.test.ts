import { describe, expect, it } from 'vitest';
import { expandToVertices } from '../src/map/trackAppearance';

describe('expandToVertices', () => {
  it('gives two vertices to both ends and four to the other points', () => {
    expect(expandToVertices([0, 5, 9])).toEqual([0, 0, 5, 5, 5, 5, 9, 9]);
  });
});
