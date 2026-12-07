// Shop trades (R6 #70): what a theme offers. The engine (town/trades.ts) decides which shop gets which trade from its surroundings; the theme says what the trades are and how they look.
import type { Builder } from './geo';

/** The facts about a shop's surroundings a trade can favour (each 0..1). */
export type TradeNear = Partial<Record<'water' | 'corner' | 'green', number>>;

export interface TradeDef {
  id: string;
  /** Display name (follow card, bubbles). */
  name: string;
  /** Awning colour (hex). */
  awning: number;
  /** Base likelihood; a trade scores `weight * (1 + sum(near[k] * fact[k]))` before the hash and the neighbour rule. */
  weight: number;
  near: TradeNear;
}

/**
 * The trades of a world. `sign` and `stand` build in the wall frame of the street decor: the wall surface is z = 0, +z points out into the street, x runs along the wall, y is up (from the sidewalk) and
 * the prop is centred at x = 0. A stand reaches no further than about 0.09 out, a sign about 0.12. Level of detail 0 or 1; beyond that nothing is drawn. `trade` indexes `trades`.
 */
export interface TradeKit {
  trades: readonly TradeDef[];
  /** Looks per stand (the sign has one). */
  standVariants: number;
  sign(b: Builder, trade: number, lod: number): void;
  stand(b: Builder, trade: number, variant: number, lod: number): void;
}
