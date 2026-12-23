const world = (dx, dy, f) => { g.save(); g.translate(dx, dy); f(); flush(); g.restore(); };
sky(); ground();
world(0, 0, frost); world(0, 0, cloudrest); world(0, 0, lantern); world(-10, -18, hearth); world(0, 0, palm); world(0, 0, between);
world(650, -55, bay); world(0, 0, wild); world(0, 0, seaLife);
nightfall();
kelp();
g.save(); g.translate(1655, 244); g.scale(0.9, 0.9); g.translate(-1655, -264); redDust(); g.restore();
skyLife();
