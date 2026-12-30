import { describe, expect, it } from 'vitest';
import { AppError } from '../src/errors';
import { parseIgc } from '../src/igc/parseIgc';
import shortFlight from './fixtures/short-flight.igc?raw';

const FIX = 'B1000004547500N00613000EA0120001250';

describe('parseIgc', () => {
  it.each(['HFDTE290726', 'HFDTEDATE:290726,01'])('reads the date of %s', (record) => {
    expect(parseIgc(`${record}\r\n${FIX}`).header.date).toEqual({ day: 29, month: 7, year: 2026 });
  });

  it('reads the pilot', () => {
    expect(parseIgc(shortFlight).header.details).toEqual({ pilot: 'Jean Dupont' });
  });

  it('reads the wing, the site and the instrument', () => {
    const headers = ['HFGTYGLIDERTYPE:Wing GT', 'HOSITSite:Some hill: north', 'HFFTYFRTYPE:Maker,Model 2'];
    expect(parseIgc([...headers, FIX].join('\n')).header.details).toEqual({
      glider: 'Wing GT',
      site: 'Some hill: north',
      instrument: 'Maker, Model 2',
    });
  });

  it('reads the passenger', () => {
    const { header } = parseIgc(['HFCM2CREW2:Dominique Exemple', FIX].join('\n'));
    expect(header.details.passenger).toBe('Dominique Exemple');
  });

  it('ignores the values that the instrument does not know', () => {
    const headers = ['HFGIDGLIDERID:N/A', 'HFCIDCOMPETITIONID:', 'HFPLTPILOT:NIL', 'HFPLTPILOT:Nila', 'HFDTM100GPSDATUM:WGS-84'];
    expect(parseIgc([...headers, FIX].join('\n')).header.details).toEqual({ pilot: 'Nila' });
  });

  it('returns no date and no details when they are missing or empty', () => {
    expect(parseIgc(`HFPLTPILOT: \n${FIX}`).header).toEqual({ date: null, details: {} });
  });

  it('reads the position and altitudes of each point', () => {
    const { fixes, skippedLines } = parseIgc(shortFlight);
    expect(fixes).toHaveLength(6);
    expect(skippedLines).toBe(0);
    expect(fixes[0]!.utcSeconds).toBe(36000);
    expect(fixes[0]!.latitude).toBeCloseTo(45.791667, 6);
    expect(fixes[0]!.longitude).toBeCloseTo(6.216667, 6);
    expect(fixes[0]!.pressureAltitude).toBe(1200);
    expect(fixes[0]!.gpsAltitude).toBe(1250);
    expect(fixes[0]!.has3dFix).toBe(true);
  });

  it('returns negative values for south and west', () => {
    const [fix] = parseIgc('B1000004547500S00613000WA0120001250').fixes;
    expect(fix!.latitude).toBeCloseTo(-45.791667, 6);
    expect(fix!.longitude).toBeCloseTo(-6.216667, 6);
  });

  it('reads negative altitudes', () => {
    const [fix] = parseIgc('B1000004547500N00613000EA-0012-0012').fixes;
    expect(fix!.pressureAltitude).toBe(-12);
    expect(fix!.gpsAltitude).toBe(-12);
  });

  it('skips and counts truncated records and empty positions', () => {
    const emptyPosition = 'B1000010000000N00000000EV0000000000';
    const result = parseIgc([FIX, 'B10000145475', emptyPosition].join('\n'));
    expect(result.fixes).toHaveLength(1);
    expect(result.skippedLines).toBe(2);
  });

  it('throws when there is no GPS point', () => {
    const parse = () => parseIgc('hello\nworld');
    expect(parse).toThrow(AppError);
    expect(parse).toThrow('errors.noGpsFixes');
  });
});
