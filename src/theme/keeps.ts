// Words for the keepsake features (R7: #74 names and signs, #80 island codes, #78 memory book, #77 ideas). `{...}` are filled in by the UI.

/** What the memory book counts (see town/tally.ts). */
export type Built = 'homes' | 'shops' | 'roads' | 'rivers' | 'piers' | 'trees' | 'hills';

/** The ideas (see town/ideas.ts). */
export type Idea = 'grove' | 'bridge' | 'sunset' | 'pier' | 'name' | 'paint' | 'hill' | 'follow' | 'photo';

export type MenuIcon = 'weather' | 'generate' | 'reset' | 'soundOn' | 'soundOff' | 'musicOn' | 'musicOff' | 'book' | 'share' | 'load' | 'towns' | 'ideas';

export interface KeepsText {
  /** Optional ideas (#77). `on` and `off` are the menu item in each state. */
  ideas: { on: string; off: string; heading: string; skip: string; never: string; done: string; text: Readonly<Record<Idea, string>> };
  /** The memory book (#78). `{n}` a number, `{island}` the island's name; each count has one and many. */
  book: {
    item: string; title: string; soFar: string; empty: string; older: string; newer: string; movedIn: string; nobody: string; more: string; built: string; quiet: string; named: string;
    counts: Readonly<Record<Built, readonly [string, string]>>;
  };
  /** The one top-right menu button of these features. */
  menu: { label: string; icon: string; close: string; sound: { on: string; off: string }; music: { on: string; off: string }; /** Accessible names of the two volume sliders. */ volume: { sound: string; music: string }; icons: Record<MenuIcon, string> };
  /** Island codes (#80). */
  share: {
    item: string; loadItem: string; hint: string; copyLink: string; copyCode: string; copied: string; making: string;
    paste: string; load: string; loadHint: string; bad: string;
  };
  /** The save manager (#241). `{world}` a world's name, `{what}` the save a control acts on (its name, or its world and date). */
  towns: {
    item: string; save: string; update: string; saveNew: string; empty: string; load: string; rename: string; del: string; unreadable: string; placeholder: string; nameLabel: string; label: string;
    saved: string; updated: string; full: string; failed: string; lost: string;
  };
  /** Names and shop signs (#74). `story` is one line about a resident by what they are doing: `{who}` their first name, `{out}` and `{back}` their work hours. */
  tags: {
    button: { hint: string; icon: string };
    title: string; sign: string; auto: string; name: string; placeholder: string; save: string; nothing: string;
    nobody: string;
    /** By act id (the engine's `CoreAct`s, `early` and `idle`, and any act of the theme); an act without a line reads `{who}: ` plus its follow-card sentence. */
    story: Readonly<Record<string, string>>;
  };
}
