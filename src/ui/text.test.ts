import { describe, expect, it } from 'vitest';
import { WORLDS } from '../theme/registry';
import { GENERATE_LABEL } from './text';

describe('Generate Town (#242)', () => {
  it('is one label for every world; each keeps its own hint and reset label', async () => {
    expect(GENERATE_LABEL).toBe('Generate Town');
    for (const w of WORLDS.filter((x) => x.load)) {
      const t = (await w.load!()).text;
      expect(t.generate, w.id).not.toHaveProperty('label');
      expect(t.generate.hint.length, w.id).toBeGreaterThan(10);
      expect(t.reset.label.length, w.id).toBeGreaterThan(3);
    }
  });
});
