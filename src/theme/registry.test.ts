import { describe, expect, it } from 'vitest';
import { PICKER_WORLDS, WORLDS, activeWorld, isWorldId, world, type World } from './registry';
import { allWorldsFlag, worldAccess } from './access';
import { chooseWorld } from './boot';

describe('registry', () => {
  it('lists the nine worlds, the Bay first, with three highlights each and unique ids', () => {
    // (Hearthmoor is a developer world until its release: playable with ?worlds=all, hidden from the picker; the orchestrator flips `dev` at release)
    expect(PICKER_WORLDS.map((w) => w.id)).toEqual(['bay', 'reddust', 'kelp', 'lantern', 'oasis', 'frostfjord', 'cloudrest', 'wildwood']);
    expect(WORLDS.map((w) => w.id)).toEqual(['bay', 'reddust', 'kelp', 'lantern', 'hearthmoor', 'oasis', 'frostfjord', 'cloudrest', 'wildwood', 'proof']); // (append-only: the island-code index order)
    expect(new Set(WORLDS.map((w) => w.id)).size).toBe(10);
    for (const w of WORLDS) { expect(w.name.length).toBeGreaterThan(2); expect(w.pitch.length).toBeGreaterThan(10); expect(w.highlights).toHaveLength(3); expect(w.accent).toBeGreaterThan(0); }
    expect(world('bay').name).toBe('Porchlight Bay');
    expect(world('bay').music?.title).toBe('Noon By The Bay');
    expect(WORLDS.filter((w) => w.music)).toHaveLength(1);
  });
  it('the picker lists no developer world', () => {
    expect(PICKER_WORLDS).toHaveLength(8);
    expect(PICKER_WORLDS.some((w) => w.dev)).toBe(false);
    expect(PICKER_WORLDS.map((w) => w.id)).not.toContain('proof');
  });
  it('only the Bay, Hearthmoor and the proof world have a loader, and each loads a theme with its id', async () => {
    expect(WORLDS.filter((w) => w.load).map((w) => w.id)).toEqual(['bay', 'hearthmoor', 'proof']);
    expect(WORLDS.filter((w) => w.dev).map((w) => w.id)).toEqual(['hearthmoor', 'proof']);
    expect((await world('hearthmoor').load!()).id).toBe('hearthmoor');
    expect((await world('bay').load!()).id).toBe('bay');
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
    { ...world('reddust') },
  ];
  it('is playable for the Bay and coming soon for the others', () => {
    expect(worldAccess('bay')).toBe('playable');
    for (const w of WORLDS.slice(1)) expect(worldAccess(w.id)).toBe('comingSoon');
    expect(worldAccess('proof')).toBe('comingSoon'); // (a developer world needs ?worlds=all)
    expect(worldAccess('hearthmoor')).toBe('comingSoon');
    expect(worldAccess('hearthmoor', { all: true })).toBe('playable');
    expect(worldAccess('proof', { all: true })).toBe('playable');
    expect(worldAccess('unknown')).toBe('comingSoon');
  });
  it('knows the locked state, and nothing is locked in Release 9', () => {
    expect(worldAccess('kelp', { worlds: fake })).toBe('locked');
    expect(worldAccess('reddust', { worlds: fake })).toBe('comingSoon');
    expect(WORLDS.some((w) => w.locked)).toBe(false);
  });
  it('?worlds=all opens every implemented world, and never an unbuilt one', () => {
    expect(allWorldsFlag('?worlds=all')).toBe(true);
    expect(allWorldsFlag('?worlds=1')).toBe(false);
    expect(allWorldsFlag('')).toBe(false);
    expect(worldAccess('kelp', { worlds: fake, all: true })).toBe('playable');
    expect(worldAccess('reddust', { worlds: fake, all: true })).toBe('comingSoon');
    expect(worldAccess('kelp', { all: true })).toBe('comingSoon');
  });
});

describe('boot choice', () => {
  it('uses a playable id, and falls back to the Bay for unknown, coming soon or missing ids', () => {
    expect(chooseWorld('bay')).toBe('bay');
    expect(chooseWorld('kelp')).toBe('bay');
    expect(chooseWorld('nonsense')).toBe('bay');
    expect(chooseWorld('proof')).toBe('bay');
    expect(chooseWorld('hearthmoor')).toBe('bay');
    expect(chooseWorld(null)).toBe('bay');
  });
});
