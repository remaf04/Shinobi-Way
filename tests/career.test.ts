import { describe, expect, it } from 'vitest';
import { balance, elements, getMission, jutsuList, missions, outfits, weapons } from '../src/game/data';
import { gainReward, spendPoint } from '../src/game/progression';
import type { ElementId } from '../src/game/types';
import { buy, buyBlocked, canStudy, missionReward } from '../src/game/village';
import { newSave, withElement, type Save } from '../src/state/save';
import { playMission } from './simulate';

/** Spends points and gold the way a sensible player would. */
function prepare(s: Save): Save {
  while (s.statPoints > 0) s = spendPoint(s, s.element);
  const study = jutsuList.filter((j) => canStudy(s, j)).sort((a, b) => a.levelReq - b.levelReq);
  for (const j of study) if (j.element) s = learn(s, j.id);
  for (const [kind, list] of [['weapon', weapons], ['outfit', outfits]] as const) {
    const current = list.find((x) => x.id === s[kind])!;
    const best = list.filter((x) => x.price > current.price && !buyBlocked(s, kind, x.id)).at(-1);
    if (best) s = buy(s, kind, best.id);
  }
  for (const j of study) if (!j.element) s = learn(s, j.id);
  return s;
}
/** With all four slots full, a new jutsu replaces the weakest one. */
function learn(s: Save, id: string): Save {
  if (buyBlocked(s, 'jutsu', id)) return s;
  s = buy(s, 'jutsu', id);
  const power = (x: string) => jutsuList.find((j) => j.id === x)!.power;
  const best = [...s.learnedJutsu].sort((a, b) => power(b) - power(a)).slice(0, balance.maxEquippedJutsu);
  return { ...s, equippedJutsu: best };
}

function career(element: ElementId, seed: number) {
  let s = prepare(withElement(newSave(), element));
  let played = 0, lost = 0, stepDown = 0;
  const perLevel: number[] = [];
  while (s.level < balance.maxLevel && played < 1000) {
    const open = missions.filter((m) => m.levelReq <= s.level);
    const m = open[Math.max(0, open.length - 1 - stepDown)];
    played++;
    perLevel[s.level] = (perLevel[s.level] ?? 0) + 1;
    if (playMission(s, m, seed * 1000 + played)) {
      const before = s.level;
      s = prepare(gainReward(s, missionReward(m)));
      stepDown = s.level > before ? 0 : Math.max(0, stepDown);
    } else { lost++; stepDown++; }
  }
  return { played, lost, perLevel, end: s };
}

describe('a career from level 1 to 20 (spec 14)', () => {
  const runs = elements.map((e) => ({ id: e.id, all: Array.from({ length: 12 }, (_, i) => career(e.id, i + 1)) }));
  it('takes a reasonable number of missions with every element', () => {
    for (const r of runs) {
      const avg = (f: (x: (typeof r.all)[0]) => number) => r.all.reduce((a, x) => a + f(x), 0) / r.all.length;
      const played = avg((x) => x.played);
      console.log(`CAREER ${r.id.padEnd(9)} ${played.toFixed(0)} missions, ${avg((x) => x.lost).toFixed(0)} lost, ${avg((x) => x.end.gold).toFixed(0)} gold left | per level ` +
        Array.from({ length: 19 }, (_, i) => avg((x) => x.perLevel[i + 1] ?? 0).toFixed(0)).join(' ') + ` | ends with ${r.all[0].end.weapon}, ${r.all[0].end.outfit}, ${r.all[0].end.learnedJutsu.length} jutsu`);
      expect(played).toBeGreaterThan(60);
      expect(played).toBeLessThan(170);
    }
  });
  it('gives each mission a fair chance at its own level', () => {
    for (const m of missions) {
      const rates = elements.map((e) => {
        let wins = 0;
        const n = 80;
        // Geared as a player who has just reached this level: last tier's gear, most of the jutsu.
        let s: Save = { ...withElement(newSave(), e.id), level: m.levelReq, statPoints: 2 * (m.levelReq - 1), gold: 1e6 };
        s = { ...prepare({ ...s, level: Math.max(1, m.levelReq - 1) }), level: m.levelReq };
        for (let i = 0; i < n; i++) if (playMission(s, m, i * 31 + 7)) wins++;
        return (100 * wins) / n;
      });
      const mean = rates.reduce((a, b) => a + b, 0) / 5;
      console.log(`MISSION L${String(m.levelReq).padEnd(2)} ${m.name.padEnd(22)} ${mean.toFixed(0).padStart(3)}% | ` + elements.map((e, i) => `${e.id} ${rates[i].toFixed(0)}`).join(', ') + ` | ${JSON.stringify(missionReward(getMission(m.id)))}`);
      expect.soft(mean, m.name).toBeGreaterThanOrEqual(55);
      expect.soft(mean, m.name).toBeLessThanOrEqual(m.levelReq === 1 ? 100 : 95);
    }
  });
});
