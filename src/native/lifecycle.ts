export interface Hooks { pause(): void; resume(): void }

/** Turn "is the app in front?" reports (lock, call, app switch) into one pause and one resume each. */
export function createLifecycle() {
  let held = false, hooks: Hooks | null = null;
  return {
    get held() { return held; },
    attach(h: Hooks): void { hooks = h; if (held) h.pause(); },
    active(isActive: boolean): void {
      if (isActive === !held) return;
      held = !isActive;
      if (held) hooks?.pause(); else hooks?.resume();
    },
  };
}
