// Words for the keepsake features (R7: #74 names and signs, #80 island codes, #78 memory book, #77 ideas). `{...}` are filled in by the UI.
import type { Act } from '../town/life';

export interface KeepsText {
  /** The one top-right menu button of these features. */
  menu: { label: string; icon: string; close: string };
  /** Island codes (#80). */
  share: {
    item: string; loadItem: string; hint: string; copyLink: string; copyCode: string; copied: string; making: string;
    paste: string; load: string; loadHint: string; bad: string;
  };
  /** Names and shop signs (#74). `story` is one line about a resident by what they are doing: `{who}` their first name, `{out}` and `{back}` their work hours. */
  tags: {
    button: { hint: string; icon: string };
    title: string; sign: string; auto: string; name: string; placeholder: string; save: string; nothing: string;
    nobody: string;
    story: Readonly<Record<Act | 'early' | 'idle', string>>;
  };
}
