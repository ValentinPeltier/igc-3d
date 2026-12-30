import { describe, expect, it } from 'vitest';
import { type FlyingSiteList, tidyName, toFlyingSites } from '../src/places/flyingSites';

function site(uses: string, status = 'actif', usages = 'parapente;delta') {
  return {
    geometry: { coordinates: [5.9, 45.3] as [number, number] },
    properties: {
      toponym: 'SAINT-HILAIRE - SUD',
      status,
      possible_usages_text: usages,
      flying_functions_text: uses,
      altitude: 960,
    },
  };
}

describe('toFlyingSites', () => {
  it('keeps the take-offs and landings of paragliders', () => {
    const list: FlyingSiteList = {
      features: [site('décollage;atterrissage'), site('treuil'), site('décollage', 'interdit')],
    };
    expect(toFlyingSites(list).map(({ kind }) => kind)).toEqual(['takeoff', 'landing']);
    expect(toFlyingSites({ features: [site('décollage', 'actif', 'delta')] })).toEqual([]);
  });

  it('writes capitals as a name', () => {
    expect(tidyName('SAINT-HILAIRE - SUD')).toBe('Saint-Hilaire - Sud');
    expect(tidyName('COL DE LA FORCLAZ - Montmin (le champ du bas)')).toBe('Col de la Forclaz - Montmin');
  });
});
