import { describe, expect, it } from 'vitest';
import { Builder } from './geo';
import { PICKER_WORLDS, WORLDS, activeWorld, isWorldId, world, type World } from './registry';
import { allWorldsFlag, worldAccess } from './access';
import { chooseWorld } from './boot';

describe('lean far trees (worlds with `leanTrees`, render/budget.ts)', () => {
  it('lod 3 costs under half of the far shape', async () => {
    for (const w of WORLDS) {
      const p = w.load && (await w.load()).props;
      if (!p?.leanTrees) continue;
      for (const kind of ['round', 'conifer', 'blossom'] as const) {
        const tris = (lod: number) => { const b = new Builder(); p.tree(b, kind, 0, 0, 1, lod, 1); return b.geometry().index!.count / 3; };
        expect(tris(3), `${w.id} ${kind}`).toBeLessThanOrEqual(tris(2));
        if (kind !== 'conifer') expect(tris(3), `${w.id} ${kind}`).toBeLessThan(tris(2) / 2); // (the palms)
      }
    }
  });
});

describe('registry', () => {
  it('lists the nine worlds, the Bay first, with a sentence each and unique ids', () => {
    expect(WORLDS.filter((w) => w.id !== 'proof').map((w) => w.id)).toEqual(['bay', 'reddust', 'kelp', 'lantern', 'hearthmoor', 'oasis', 'frostfjord', 'cloudrest', 'wildwood']);
    expect(WORLDS[WORLDS.length - 1]!.id).toBe('proof'); // (the developer world is last: the island-code index order is append-only)
    expect(new Set(WORLDS.map((w) => w.id)).size).toBe(10);
    for (const w of WORLDS) { expect(w.name.length).toBeGreaterThan(2); expect(w.pitch.length).toBeGreaterThan(10); expect(w.pitch.length).toBeLessThanOrEqual(60); expect(w.accent).toBeGreaterThan(0); }
    expect(world('bay').name).toBe('Porchlight Bay');
    expect(world('bay').music?.title).toBe('Noon By The Bay');
    expect(WORLDS.filter((w) => w.music)).toHaveLength(1);
  });
  it('the picker lists every world but the developer ones (proof)', () => {
    expect(PICKER_WORLDS).toHaveLength(WORLDS.length - WORLDS.filter((w) => w.dev).length);
    expect(PICKER_WORLDS.some((w) => w.dev)).toBe(false);
    expect(PICKER_WORLDS.map((w) => w.id)).not.toContain('proof');
  });
  it('only the built worlds have a loader, and each loads a theme with its id', async () => {
    expect(WORLDS.filter((w) => w.load).map((w) => w.id)).toEqual(['bay', 'reddust', 'kelp', 'lantern', 'hearthmoor', 'oasis', 'frostfjord', 'cloudrest', 'wildwood', 'proof']);
    expect(WORLDS.filter((w) => w.dev).map((w) => w.id)).toEqual(['proof']);
    expect((await world('cloudrest').load!()).id).toBe('cloudrest');
    expect((await world('reddust').load!()).id).toBe('reddust');
    expect((await world('hearthmoor').load!()).id).toBe('hearthmoor');
    expect((await world('bay').load!()).id).toBe('bay');
    expect((await world('frostfjord').load!()).id).toBe('frostfjord');
    expect((await world('lantern').load!()).id).toBe('lantern');
    expect((await world('oasis').load!()).id).toBe('oasis');
    expect((await world('reddust').load!()).id).toBe('reddust');
    expect((await world('wildwood').load!()).id).toBe('wildwood');
    expect((await world('kelp').load!()).id).toBe('kelp');
    expect((await world('proof').load!()).id).toBe('proof');
    expect(activeWorld().id).toBe('bay');
    expect(isWorldId('bay')).toBe(true);
    expect(isWorldId('nope')).toBe(false);
  });
});

describe('worldAccess', () => {
  const fake: World[] = [
    { ...world('bay'), id: 'bay' },
    { ...world('bay'), id: 'kelp', locked: true },
    { ...world('proof') },
  ];
  it('is playable for the built worlds (Bay, Hearthmoor, Frostfjord, Lantern Valley, Palm Oasis) and coming soon for the others', () => {
    expect(worldAccess('bay')).toBe('playable');
    for (const w of WORLDS.slice(1)) expect(worldAccess(w.id)).toBe(w.load && !w.dev ? 'playable' : 'comingSoon');
    expect(worldAccess('proof')).toBe('comingSoon'); // (a developer world needs ?worlds=all)
    expect(worldAccess('lantern')).toBe('playable');
    expect(worldAccess('oasis')).toBe('playable');
    expect(worldAccess('hearthmoor')).toBe('playable');
    expect(worldAccess('hearthmoor', { all: true })).toBe('playable');
    expect(worldAccess('proof', { all: true })).toBe('playable');
    expect(worldAccess('cloudrest')).toBe('playable'); // (released in Release 12)
    expect(worldAccess('reddust')).toBe('playable');
    expect(worldAccess('cloudrest', { all: true })).toBe('playable');
    expect(worldAccess('frostfjord')).toBe('playable'); // (released in Release 10)
    expect(worldAccess('frostfjord', { all: true })).toBe('playable');
    expect(worldAccess('unknown')).toBe('comingSoon');
  });
  it('knows the locked state, and nothing is locked in Release 9', () => {
    expect(worldAccess('kelp', { worlds: fake })).toBe('locked');
    expect(worldAccess('proof', { worlds: fake })).toBe('comingSoon'); // (a developer world)
    expect(WORLDS.some((w) => w.locked)).toBe(false);
  });
  it('?worlds=all opens every implemented world, and never an unbuilt one', () => {
    expect(allWorldsFlag('?worlds=all')).toBe(true);
    expect(allWorldsFlag('?worlds=1')).toBe(false);
    expect(allWorldsFlag('')).toBe(false);
    expect(worldAccess('kelp', { worlds: fake, all: true })).toBe('playable');
    expect(worldAccess('kelp', { all: true })).toBe('playable');
    expect(worldAccess('proof', {})).toBe('comingSoon'); // (a developer world: hidden without ?worlds=all)
    expect(worldAccess('wildwood', { all: true })).toBe('playable');
    expect(worldAccess('wildwood')).toBe('playable'); // (released in Release 13)
    expect(worldAccess('kelp')).toBe('playable');
  });
});

describe('boot choice', () => {
  it('uses a playable id, and falls back to the Bay for unknown, coming soon or missing ids', () => {
    expect(chooseWorld('bay')).toBe('bay');
    expect(chooseWorld('kelp')).toBe('kelp'); // (released in Release 13)
    expect(chooseWorld('wildwood')).toBe('wildwood');
    expect(chooseWorld('nonsense')).toBe('bay');
    expect(chooseWorld('proof')).toBe('bay');
    expect(chooseWorld('reddust')).toBe('reddust');
    expect(chooseWorld('cloudrest')).toBe('cloudrest');
    expect(chooseWorld('lantern')).toBe('lantern');
    expect(chooseWorld('oasis')).toBe('oasis');
    expect(chooseWorld('hearthmoor')).toBe('hearthmoor');
    expect(chooseWorld('frostfjord')).toBe('frostfjord');
    expect(chooseWorld(null)).toBe('bay');
  });
});
