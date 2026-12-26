import { afterAll, describe, expect, it } from 'vitest';
import { Color, SRGBColorSpace } from 'three';
import { daylight, newDaylight, riverColour } from './daylight';
import { setTheme } from '../theme';
import { bayTheme } from '../theme/bay';
import { lanternTheme } from '../theme/lantern';
import { wildwoodTheme } from '../theme/wildwood';

describe('water at dawn and dusk', () => {
  afterAll(() => setTheme(bayTheme));
  it.each([['bay', bayTheme], ['lantern', lanternTheme], ['wildwood', wildwoodTheme]] as const)('stays blue in %s, neither white nor grey', (_, world) => {
    setTheme(world);
    for (const hour of [6, 19]) {
      const hsl = riverColour(daylight(hour, newDaylight()), hour).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);
      expect(hsl.h).toBeGreaterThan(0.48);
      expect(hsl.h).toBeLessThan(0.65);
      expect(hsl.s).toBeGreaterThan(0.25);
      expect(hsl.l).toBeLessThan(0.62);
    }
  });
});
