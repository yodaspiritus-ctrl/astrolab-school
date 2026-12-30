import { describe, expect, it } from 'vitest';
import { BODY_BY_ID } from '../../src/data/bodies';
import { getFacts } from '../../src/domain/facts';

function factMap(bodyId: keyof typeof BODY_BY_ID): Record<string, string> {
  return Object.fromEntries(getFacts(BODY_BY_ID[bodyId]).map((fact) => [fact.label, fact.value]));
}

describe('information card facts', () => {
  it('formats Earth with readable NASA reference data', () => {
    expect(factMap('earth')).toMatchObject({
      Diameter: '12,756 km',
      'Distance from Sun': '149.6 million km (1.00 AU)',
      'Orbital period': '365.2 days (1.00 year)',
      'Rotation period': '23.9 hours',
      'Axial tilt': '23.4°',
    });
  });

  it('uses AU and years for the outer planets', () => {
    expect(factMap('jupiter')['Distance from Sun']).toBe('778.5 million km (5.20 AU)');
    expect(factMap('jupiter')['Orbital period']).toBe('4,331 days (11.86 years)');
    expect(factMap('neptune')['Distance from Sun']).toBe('4.52 billion km (30.2 AU)');
  });

  it('marks retrograde rotation and reports the Moon distance from Earth', () => {
    expect(factMap('venus')['Rotation period']).toBe('243.0 days, retrograde');
    expect(factMap('uranus')['Rotation period']).toBe('17.2 hours, retrograde');
    expect(factMap('moon')['Distance from Earth']).toBe('384,400 km');
    expect(factMap('moon')['Orbital period']).toBe('27.32 days');
  });

  it('does not invent a distance or orbit for the Sun', () => {
    const sun = factMap('sun');
    expect(sun.Diameter).toBe('1,392,700 km');
    expect(sun['Distance from Sun']).toBeUndefined();
    expect(sun['Orbital period']).toBeUndefined();
  });

  it('gives every body a non-empty fact list', () => {
    for (const body of Object.values(BODY_BY_ID)) {
      const facts = getFacts(body);
      expect(facts.length).toBeGreaterThanOrEqual(3);
      for (const fact of facts) {
        expect(fact.label.length).toBeGreaterThan(1);
        expect(fact.value.length).toBeGreaterThan(1);
      }
    }
  });
});
