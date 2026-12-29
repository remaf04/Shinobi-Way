import { describe, expect, it } from 'vitest';
import { elements, enemies } from '../src/game/data';
import { mixed, neverCharge, onlyAttack, simulate, type Setup } from './simulate';

const average = (enemyId: string, setup: Setup) => {
  const all = elements.map((e) => simulate(e.id, enemyId, setup));
  return { win: all.reduce((a, x) => a + x.win, 0) / 5, turns: all.reduce((a, x) => a + x.turns, 0) / 5, all };
};

/** The enemies a new player meets. Later ones are covered by career.test.ts. */
const starters = enemies.filter((e) => e.level <= 5);

describe('balance targets (spec 14), level 1', () => {
  const r = Object.fromEntries(starters.map((e) => [e.id, average(e.id, {})]));
  it('reports win rates', () => {
    for (const e of starters) {
      const x = r[e.id];
      console.log(`${e.name.padEnd(15)} ${x.win.toFixed(0).padStart(3)}% in ${x.turns.toFixed(1)} turns | ` +
        elements.map((el, i) => `${el.id} ${x.all[i].win.toFixed(0)}%`).join(', ') +
        ` | no charge ${average(e.id, { policy: neverCharge }).win.toFixed(0)}% | attack only ${average(e.id, { policy: onlyAttack }).win.toFixed(0)}%`);
    }
  });
  it('rewards using all three actions', () => {
    const [m, n, a] = [mixed, neverCharge, onlyAttack].map((policy) => average('road_bandit', { policy }).win);
    expect(m).toBeGreaterThanOrEqual(n + 5);
    expect(n).toBeGreaterThan(a);
  });
  it('hits the difficulty bands', () => {
    expect(r.straw_sentinel.win).toBeGreaterThan(90);
    expect(r.road_bandit.win).toBeGreaterThanOrEqual(60);
    expect(r.road_bandit.win).toBeLessThanOrEqual(85);
    expect(r.gorou_redhorn.win).toBeLessThan(15);
    expect(r.road_bandit.turns).toBeGreaterThanOrEqual(6);
    expect(r.road_bandit.turns).toBeLessThanOrEqual(14);
  });
});

describe('affinity targets (spec 14), level 10', () => {
  const foes = enemies.filter((e) => !e.boss && e.jutsu.length && e.level <= 5);
  const rate = (pointsFor: (own: string) => string | null) => {
    let sum = 0;
    for (const el of elements) for (const foe of foes) {
      const into = pointsFor(el.id);
      sum += simulate(el.id, foe.id, { n: 200, level: 10, enemyLevel: 10, points: into ? { [into]: 18 } : {} }).win;
    }
    return sum / (elements.length * foes.length);
  };
  it('makes every affinity worth taking, and none dominant', () => {
    const unspent = rate(() => null);
    const each = elements.map((e) => rate(() => e.id));
    const own = rate((id) => id);
    console.log(`unspent ${unspent.toFixed(0)}% | ` + elements.map((e, i) => `${e.id} ${each[i].toFixed(0)}%`).join(', ') + ` | own element ${own.toFixed(0)}%`);
    expect(Math.min(...each)).toBeGreaterThanOrEqual(unspent + 8);
    expect(Math.max(...each) - Math.min(...each)).toBeLessThanOrEqual(20);
    expect(own).toBeGreaterThanOrEqual(75);
    expect(own).toBeLessThanOrEqual(95);
  });
});
