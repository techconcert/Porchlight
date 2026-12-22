import { theme } from '../theme';
/** Seasons (R7 #84, docs/engine-notes.md): looks only. In `auto` the year turns slowly, starting in summer (the town's everyday look). */
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';
export type SeasonPick = 'auto' | Season;
export const SEASON_PICKS: readonly SeasonPick[] = ['auto', 'spring', 'summer', 'autumn', 'winter'];
/** Game days per season (a day is four minutes at 1x, so a season is about a quarter of an hour). */
export const SEASON_DAYS = 4;
const YEAR: readonly Season[] = ['summer', 'autumn', 'winter', 'spring'];

export const seasonAt = (pick: SeasonPick, day: number): Season => {
  if (pick !== 'auto') return pick;
  const year = theme().ambience.year ?? YEAR; // (a theme may turn the year its own way, R10 Frostfjord)
  return year[Math.floor(Math.max(0, day) / SEASON_DAYS) % year.length]!;
};
