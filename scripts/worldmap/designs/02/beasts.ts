// Flat gouache animals in the style of the rest of the map. (x, y) = the ground under them, h = height to the top of the head, f = facing (1 right).
import { type G, type P, hash, shape, poly, line, ellipse, blobPts } from './paint';

function at(g: G, x: number, y: number, k: number, f: number, draw: () => void): void { g.save(); g.translate(x, y); g.scale(k * f, k); draw(); g.restore(); }
const shadow = (g: G, w: number) => ellipse(g, w * 0.3, 0, w, w * 0.17, 'rgba(30,20,40,0.32)');
const path = (g: G, fill: string, d: string) => { g.fillStyle = fill; g.fill(new Path2D(d)); };
const eye = (g: G, x: number, y: number, r = 1.3) => { ellipse(g, x, y, r, r, '#22160f'); ellipse(g, x - r * 0.3, y - r * 0.35, r * 0.34, r * 0.34, '#fff'); };

/** Stag (antlers), hind or fawn (spots). Drawn about 60 tall at h = 60. */
export function deer(g: G, x: number, y: number, h: number, f: number, kind: 'stag' | 'hind' | 'fawn' = 'hind'): void {
  const coat = kind === 'stag' ? '#a8662f' : kind === 'fawn' ? '#c88a4a' : '#b97a3c', dark = '#7a4a24', cream = '#f2dcae';
  at(g, x, y, h / (kind === 'stag' ? 62 : 50), f, () => {
    shadow(g, 20);
    const leg = (u: number, b: number, c: string) => { line(g, [[u, -22], [u + b, -11], [u + b * 0.3, -1]], c, 3); line(g, [[u + b * 0.3, -2], [u + b * 0.3, 0]], '#3a2418', 3.4); };
    leg(-10, -2.6, dark); leg(9, 1.6, dark); leg(-14, 1.6, coat); leg(12, -1, coat);
    path(g, coat, 'M-19,-27 C-18,-35 -6,-34 2,-33 C9,-33 11,-38 14,-45 L20,-41 C18,-33 19,-25 13,-20 C4,-16 -8,-17 -14,-19 C-18,-21 -20,-23 -19,-27Z');
    path(g, cream, 'M-13,-20 C-6,-17 6,-17 13,-21 C9,-22 -4,-23 -13,-20Z');
    path(g, cream, 'M17,-40 C19,-34 18,-28 14,-23 C16,-29 16,-35 14,-40Z');
    ellipse(g, -17, -28, 4, 6, cream, 0.5); line(g, [[-18, -32], [-22, -30]], coat, 3.4);
    line(g, [[-14, -31], [-4, -32.4], [6, -31.6]], 'rgba(255,220,160,0.5)', 2.4);
    // head
    path(g, coat, 'M12,-46 C13,-53 22,-53 24,-49 L31,-44 C32,-41 29,-40 27,-40.5 C22,-40 17,-39 14,-41Z');
    ellipse(g, 30.4, -43, 1.8, 1.6, '#3a2418');
    path(g, dark, 'M15,-49 C8,-52 6,-57 7,-59 C11,-58 15,-55 18,-51Z'); path(g, coat, 'M19,-50 C17,-56 19,-61 21,-62 C24,-58 24,-54 22,-50Z'); path(g, '#e8b48c', 'M20,-51 C19,-55 20,-58 21,-59 C23,-57 23,-54 21,-51Z');
    eye(g, 21.5, -46.4);
    if (kind === 'stag') for (const [dx, c] of [[-3.4, '#b89868'], [2, '#e8d0a0']] as const) { line(g, [[17 + dx, -51], [13 + dx, -60], [15 + dx, -68], [21 + dx, -73]], c, 2.4); line(g, [[13.4 + dx, -60], [7 + dx, -65]], c, 2); line(g, [[14.6 + dx, -66], [10 + dx, -73]], c, 2); line(g, [[17 + dx, -53], [23 + dx, -59]], c, 1.8); }
    if (kind === 'fawn') for (let i = 0; i < 9; i++) ellipse(g, -13 + (i % 5) * 5 + (i > 4 ? 2 : 0), -30 + Math.floor(i / 5) * 4, 1.3, 1.1, '#fbeed0');
  });
}
export function bear(g: G, x: number, y: number, h: number, f: number): void {
  const coat = '#8a5734', dark = '#5e3a24', lit = '#b07c4c';
  at(g, x, y, h / 46, f, () => {
    shadow(g, 30);
    for (const [u, c] of [[-17, dark], [12, dark], [-24, coat], [5, coat]] as const) { path(g, c, `M${u},-20 C${u - 2},-10 ${u},-4 ${u - 1},0 L${u + 12},0 C${u + 12},-4 ${u + 9},-4 ${u + 9},-6 L${u + 11},-20Z`); ellipse(g, u + 8, -1.4, 4.6, 2, c); }
    path(g, coat, 'M-28,-18 C-31,-32 -20,-42 -7,-40 C0,-39 4,-44 12,-40 C22,-36 24,-24 20,-18 C14,-10 -20,-10 -28,-18Z');
    path(g, lit, 'M-23,-32 C-18,-40 -8,-38 -2,-37 C4,-42 12,-40 17,-35 C8,-38 4,-35 -2,-33 C-10,-35 -16,-34 -23,-32Z');
    ellipse(g, -29, -26, 4, 4.6, coat);
    ellipse(g, 19, -41, 4.6, 4.6, coat); ellipse(g, 19, -41, 2.4, 2.4, '#d8a878');
    ellipse(g, 23, -31, 12, 11, coat); ellipse(g, 30.6, -27.4, 7, 5.4, '#d8aa78'); ellipse(g, 36, -29, 2.6, 2.1, '#2a1a12');
    ellipse(g, 28, -40.6, 4.6, 4.6, coat); ellipse(g, 28.2, -40.6, 2.4, 2.4, '#d8a878');
    eye(g, 27, -34, 1.5); line(g, [[32, -24.4], [35, -25]], '#4a2c1c', 1);
  });
}
export function fox(g: G, x: number, y: number, h: number, f: number): void {
  const coat = '#d9692a', dark = '#3c2218', cream = '#fbf0da';
  at(g, x, y, h / 32, f, () => {
    shadow(g, 17);
    path(g, coat, 'M-10,-14 C-20,-22 -32,-18 -34,-8 C-34,-3 -30,-1 -27,-2 C-20,-2 -12,-6 -8,-9Z');
    path(g, cream, 'M-34,-8 C-34,-3 -30,-1 -27,-2 C-25,-3 -25,-5 -27,-6 C-29,-8 -31,-9 -34,-8Z');
    for (const [u, c] of [[-7, '#8a3c18'], [7, '#8a3c18'], [-10, dark], [10, dark]] as const) line(g, [[u, -11], [u + 1, -1]], c, 2.6);
    path(g, coat, 'M-13,-13 C-12,-21 0,-21 7,-20 L14,-24 L16,-12 C12,-7 -6,-7 -13,-13Z');
    path(g, cream, 'M14,-19 C16,-14 13,-9 7,-8 C11,-12 11,-16 14,-19Z');
    path(g, coat, 'M10,-24 C12,-31 20,-31 23,-26 L31,-20.6 C27,-18 22,-17 17,-18 C13,-19 10,-21 10,-24Z');
    path(g, cream, 'M17,-21 C22,-21 27,-21 31,-20.6 C27,-17.6 21,-16.6 16,-18.6Z');
    path(g, coat, 'M11,-27 L10,-36 L17,-29Z'); path(g, coat, 'M17,-29 L20,-37 L23,-27Z'); path(g, dark, 'M10.6,-33 L10,-36 L13,-33.6Z'); path(g, dark, 'M19.2,-34 L20,-37 L21.4,-33.6Z');
    ellipse(g, 31, -20.8, 1.8, 1.5, dark); eye(g, 21, -23.6, 1.2);
  });
}
export function rabbit(g: G, x: number, y: number, h: number, f: number, c = '#c4a888'): void {
  at(g, x, y, h / 22, f, () => {
    shadow(g, 8);
    ellipse(g, -2, -6.4, 8, 6.4, c); ellipse(g, -5.4, -4.4, 5, 4.4, '#a88c6c'); ellipse(g, -9.6, -7, 3, 3, '#fbf5e6'); ellipse(g, 3, -1.2, 4.4, 1.6, '#e8d8bc');
    ellipse(g, 5.6, -11.6, 4.8, 4.4, c); ellipse(g, 3.6, -19, 1.7, 5.4, c, -0.25); ellipse(g, 7.4, -19, 1.7, 5.4, c, 0.2); ellipse(g, 7.4, -19, 0.7, 4, '#e8a89c', 0.2);
    eye(g, 7.4, -12.4, 1); ellipse(g, 10.2, -10.6, 0.9, 0.8, '#8a4c44');
  });
}
export function owl(g: G, x: number, y: number, h: number): void {
  at(g, x, y, h / 30, 1, () => {
    path(g, '#8a6a48', 'M-11,-18 C-12,-4 -6,0 0,0 C6,0 12,-4 11,-18 C11,-31 -11,-31 -11,-18Z');
    ellipse(g, 0, -9, 7, 8, '#e8d4a8'); for (let i = 0; i < 9; i++) line(g, [[-4 + (i % 3) * 4 - 1.2, -13 + Math.floor(i / 3) * 4], [-4 + (i % 3) * 4, -11.6 + Math.floor(i / 3) * 4], [-4 + (i % 3) * 4 + 1.2, -13 + Math.floor(i / 3) * 4]], '#9a7448', 0.8);
    path(g, '#6a4c32', 'M-11,-18 C-14,-10 -11,-4 -6,-2 C-8,-8 -8,-14 -5,-19Z'); path(g, '#6a4c32', 'M11,-18 C14,-10 11,-4 6,-2 C8,-8 8,-14 5,-19Z');
    path(g, '#8a6a48', 'M-10,-24 L-11,-33 L-3,-28Z'); path(g, '#8a6a48', 'M10,-24 L11,-33 L3,-28Z');
    for (const u of [-4.6, 4.6]) { ellipse(g, u, -21, 5, 5, '#f4e6c4'); ellipse(g, u, -21, 3, 3, '#f0b030'); ellipse(g, u, -21, 1.7, 1.7, '#22160f'); ellipse(g, u - 0.7, -21.7, 0.6, 0.6, '#fff'); }
    poly(g, [[-1.7, -18.6], [1.7, -18.6], [0, -14.8]], '#d88c28');
    for (const u of [-3.6, 3.6]) line(g, [[u - 2, 1], [u, -0.6], [u + 2, 1]], '#d8a040', 1.6);
  });
}
export function badger(g: G, x: number, y: number, h: number, f: number): void {
  at(g, x, y, h / 18, f, () => {
    shadow(g, 14);
    for (const u of [-9, -3, 5, 10]) line(g, [[u, -5], [u, -1]], '#2c2428', 3);
    ellipse(g, -2, -9, 13, 7.4, '#8c8a90'); ellipse(g, -4, -12, 9, 3.4, '#b4b2b8'); ellipse(g, -15, -9, 3.4, 2.4, '#d8d6d8');
    path(g, '#f6f0e4', 'M6,-14 C13,-19 20,-13 24,-6 C18,-3 10,-3 6,-6Z'); path(g, '#2c2428', 'M8,-15 C13,-15 18,-11 23,-7 L20,-6 C16,-9 12,-10 8,-10Z');
    ellipse(g, 24, -6.2, 1.8, 1.6, '#22160f'); ellipse(g, 9, -15, 2.4, 2.4, '#2c2428'); eye(g, 15.6, -10.6, 1);
  });
}
export function otter(g: G, x: number, y: number, h: number, f: number): void {
  at(g, x, y, h / 18, f, () => {
    ellipse(g, 0, 0, 20, 4, 'rgba(220,244,236,0.55)'); ellipse(g, 0, 0.6, 13, 2.4, 'rgba(30,70,86,0.5)');
    path(g, '#7a5436', 'M-6,0 C-6,-8 0,-10 3,-13 C3,-19 14,-19 15,-12 C16,-7 11,-6 9,-4 C9,-2 8,0 7,0Z'); ellipse(g, 11, -10.4, 4.6, 3.2, '#d8b488'); ellipse(g, 15, -11.6, 1.6, 1.3, '#22160f'); eye(g, 9.6, -14.4, 1); ellipse(g, 4.4, -17, 1.6, 1.8, '#5e3e28');
    line(g, [[-10, 1], [-17, -3], [-20, -7]], '#6a4830', 3);
  });
}
export function hedgehog(g: G, x: number, y: number, h: number, f: number): void {
  at(g, x, y, h / 13, f, () => {
    shadow(g, 9);
    g.beginPath(); g.moveTo(-10, -1);
    for (let i = 0; i <= 11; i++) { const a = Math.PI + (i / 11) * Math.PI * 0.86, r = i % 2 ? 13 : 10; g.lineTo(Math.cos(a) * r, -1 + Math.sin(a) * r); }
    g.lineTo(9, -1); g.fillStyle = '#6e5038'; g.fill();
    for (let i = 0; i < 14; i++) line(g, [[-7 + hash(i, 1) * 12, -2 - hash(1, i) * 8], [-9 + hash(i, 1) * 12, -4 - hash(1, i) * 8]], '#c8a878', 0.8);
    path(g, '#e8c89c', 'M4,-8 C9,-9 12,-4 15,-2.4 C11,0 6,0 4,-1Z'); ellipse(g, 15, -2.6, 1.3, 1.2, '#22160f'); eye(g, 8.6, -5, 0.9);
  });
}
export function squirrel(g: G, x: number, y: number, h: number, f: number): void {
  at(g, x, y, h / 20, f, () => {
    shadow(g, 9);
    path(g, '#c45e28', 'M-3,-2 C-16,0 -18,-14 -11,-21 C-6,-25 -1,-21 -2,-18 C-8,-19 -10,-13 -5,-9 C-2,-7 0,-5 -3,-2Z');
    path(g, '#b0511f', 'M-4,0 C-6,-9 -1,-14 4,-13 C8,-10 7,-3 5,0Z'); ellipse(g, 3.4, -5, 2.8, 4.6, '#f2dcb4');
    ellipse(g, 5, -15.4, 4.4, 4, '#b0511f'); path(g, '#b0511f', 'M2,-18 L2.6,-24 L6,-19Z'); eye(g, 6.6, -16, 1); ellipse(g, 9.2, -14.6, 0.9, 0.9, '#22160f'); ellipse(g, 7.6, -7.6, 2, 2.4, '#8a5a2c');
  });
}
export function boar(g: G, x: number, y: number, h: number, f: number): void {
  at(g, x, y, h / 24, f, () => {
    shadow(g, 17);
    for (const u of [-11, -5, 6, 11]) line(g, [[u, -8], [u, -1]], '#33241c', 3.2);
    path(g, '#6a4c3a', 'M-17,-10 C-18,-22 -4,-27 8,-23 C15,-21 20,-16 26,-10 C25,-6 21,-6 19,-7 C12,-4 -12,-3 -17,-10Z');
    for (let i = 0; i < 12; i++) { const u = -12 + i * 2; line(g, [[u, -22 - Math.sin((i / 11) * Math.PI) * 2.4], [u - 2, -26 - Math.sin((i / 11) * Math.PI) * 2.4]], '#3c281c', 1.6); }
    ellipse(g, 25.4, -9.4, 2.4, 3.2, '#c89080'); path(g, '#4a3428', 'M9,-22 L11,-29 L15,-21Z'); eye(g, 17, -15, 1.1); line(g, [[20.6, -7], [23, -9], [23, -12]], '#f8f0dc', 1.4);
  });
}
