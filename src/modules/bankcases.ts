/** Test helper (#62, #94): river cell states with every blend a real river can give. */
export function* cells(): Generator<{ st: number[]; blend: number }> {
  for (let code = 0; code < 3 ** 4; code++) {
    const st = [code % 3, Math.floor(code / 3) % 3, Math.floor(code / 9) % 3, Math.floor(code / 27) % 3].map((x) => (x === 2 ? 3 : x)); // 0 empty, 1 house, 3 river
    if (!st.includes(3)) continue;
    const rivers = [0, 1, 2, 3].filter((k) => st[k] === 3);
    for (let b = 0; b < 4 ** rivers.length; b++) {
      let blend = 0;
      rivers.forEach((k, i) => { blend += (Math.floor(b / 4 ** i) % 4) * 4 ** k; });
      const g = (k: number) => Math.floor(blend / 4 ** k) % 4 - 1;
      if ([0, 1, 2, 3].some((k) => { const o = (k + 1) % 4; if (st[k] !== 3 || st[o] !== 3) return false; const a = g(k), c = g(o); return a >= 0 && c >= 0 ? Math.abs(a - c) > 1 : (a >= 0 && a < 2) || (c >= 0 && c < 2); })) continue;
      yield { st, blend };
    }
  }
}
