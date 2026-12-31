import { describe, expect, test } from 'vitest';
import { parseIgc } from '../src/igc/parseIgc';
import { anonymizeFlight } from '../src/share/anonymizeFlight';

const FILE = [
  'AXCT123 serial',
  'HFDTEDATE:290726,01',
  'HFPLTPILOT:Jane Doe',
  'HFGTYGLIDERTYPE:Ozone Rush 6',
  'HFGIDGLIDERID:F-ABCD',
  'LXCT Jane Doe',
  'C4552000N00634000EHome of Jane',
  'B1200004552000N00634000EA0100001000003',
  'B1200014552001N00634001EA0100101001003',
  'GSIGNATURE',
].join('\r\n');

describe('flight without its details', () => {
  const anonymous = anonymizeFlight(FILE);

  test('keeps the date and the points', () => {
    expect(parseIgc(anonymous).fixes).toEqual(parseIgc(FILE).fixes);
    expect(parseIgc(anonymous).header.date).toEqual(parseIgc(FILE).header.date);
  });

  test('keeps nothing about the pilot, the wing or the instrument', () => {
    expect(parseIgc(anonymous).header.details).toEqual({});
    expect(anonymous).not.toMatch(/Jane|Ozone|F-ABCD|XCT|SIGNATURE/);
  });
});
