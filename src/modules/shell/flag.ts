// Kit v2 switch (docs/specs/kit-v2.md). Off by default; on for testing with the URL query `?kit2=1` (browser) or MC_KIT2=1 (the mesh checker). A world also has to opt in (`kit2On` in theme/bay/kit/roof2.ts).
let on = (typeof location !== 'undefined' && /[?&]kit2=1/.test(location.search)) || ((globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.MC_KIT2 === '1');
export const kit2Flag = (): boolean => on;
/** Tests and tools: turn the flag on or off at run time. */
export const setKit2Flag = (v: boolean): void => { on = v; };
