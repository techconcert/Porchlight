sky(); ground();
if (typeof frost === 'function') frost();
for (const f of ['cloudrest', 'redDust', 'lantern', 'hearth', 'palm', 'between', 'bay', 'kelp', 'wild', 'finish']) if (typeof window[f] === 'function') { window[f](); flush(); }
