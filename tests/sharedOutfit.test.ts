import { describe, expect, test } from 'vitest';
import { DEFAULT_OUTFIT } from '../src/config';
import { parseIgc } from '../src/igc/parseIgc';
import { anonymizeFlight } from '../src/share/anonymizeFlight';
import { addOutfit, readOutfit } from '../src/share/sharedOutfit';

const FILE = 'HFDTE290726\r\nB1200004552000N00634000EA0100001000';
const OUTFIT = { ...DEFAULT_OUTFIT, helmetColor: '#123456', hasShorts: true };

describe('outfit of a shared flight', () => {
  test('travels with the file, which reads as before', () => {
    const shared = addOutfit(FILE, OUTFIT);
    expect(readOutfit(shared)).toEqual(OUTFIT);
    expect(parseIgc(shared)).toEqual(parseIgc(FILE));
  });

  test('holds nothing else of the settings', () => {
    expect(addOutfit(FILE, { ...OUTFIT, trackMode: 'full' } as typeof OUTFIT)).not.toContain('trackMode');
  });

  test('takes the default of what is unknown', () => {
    const forged = `${FILE}\r\nLXXXIGC3DOUTFIT{"wingId":"<script>","helmetColor":"#123456","trackMode":"full"}`;
    expect(readOutfit(forged)).toEqual({ ...DEFAULT_OUTFIT, helmetColor: '#123456' });
  });

  test('is absent from the older links, and from the file of the sender', () => {
    expect(readOutfit(FILE)).toBeNull();
    expect(readOutfit(`${FILE}\r\nLXXXIGC3DOUTFIT{`)).toBeNull();
    expect(readOutfit(anonymizeFlight(addOutfit(FILE, OUTFIT)))).toBeNull();
  });
});
