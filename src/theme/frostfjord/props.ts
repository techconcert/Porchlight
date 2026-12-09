// Frostfjord props (R10 #159): the Bay's props with every tree a fir (a tree is a fir whatever the engine asks for; birches come with the terrain features) and the knit coats.
import type { PropKit } from '../types';
import { col } from '../geo';
import { bayTheme } from '../bay';
import { palette } from './palette';

const bay = bayTheme.props;
export const props: PropKit = {
  ...bay,
  coats: palette.coats.map(col),
  tree: (b, _kind, ...a) => bay.tree(b, 'conifer', ...a),
};
