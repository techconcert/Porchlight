// Frostfjord props (R10 #159): the Bay's props with every tree a fir (a tree is a fir whatever the engine asks for; birches come with the terrain features) and the knit coats.
import type { PropKit } from '../types';
import { col, sweep, circleSec, blob, roundRect, type V, type Builder } from '../geo';
import { bayTheme } from '../bay';
import { palette } from './palette';
import { decor } from './decor';

const bay = bayTheme.props;

/** A torch on a leaning wooden post with an iron cup and a flame (Viking: no street lamps). Returns the halo position. */
function torch(b: Builder, g: Builder, x: number, z: number): V {
  const wood = col(0x3b2e24), iron = col(0x34333a);
  sweep(b, [[x, -0.01, z], [x, 0.22, z], [x, 0.46, z]], circleSec(0.02, 7), () => wood, { up: [1, 0, 0], round: 0.3, scale: (t) => 1 - 0.25 * t });
  blob(b, [x, 0.47, z], [0.045, 0.03, 0.045], () => iron, { rows: 2, cols: 8 });
  sweep(g, [[x, 0.48, z], [x, 0.58, z]], roundRect(0.05, 0.05, 0.02, 1), () => col(0xffa84a), { up: [0, 0, 1], round: 0.5, scale: (t) => 1 - 0.7 * t });
  return [x, 0.54, z];
}

export const props: PropKit = {
  ...bay,
  coats: palette.coats.map(col),
  lamp: torch,
  decor,
  tree: (b, _kind, ...a) => bay.tree(b, 'conifer', ...a),
};
