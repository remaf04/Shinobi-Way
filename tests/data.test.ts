import { expect, it } from 'vitest';
import * as d from '../src/game/data';

const ids = (list: { id: string }[]) => list.map((x) => x.id);

it('has unique snake_case ids', () => {
  for (const list of [d.elements, d.statuses, d.jutsuList, d.weapons, d.outfits, d.enemies, d.missions]) {
    expect(new Set(ids(list)).size).toBe(list.length);
    for (const id of ids(list)) expect(id).toMatch(/^[a-z0-9]+(_[a-z0-9]+)*$/);
  }
});

it('has no broken references', () => {
  const statusRefs = [...d.jutsuList.map((j) => j.status), ...d.weapons.map((w) => w.status), ...d.enemies.map((e) => e.weaponStatus)];
  for (const s of statusRefs) if (s) {
    expect(ids(d.statuses)).toContain(s.id);
    expect(s.chance).toBeGreaterThan(0);
    expect(s.chance).toBeLessThanOrEqual(100);
  }
  for (const j of d.jutsuList) if (j.element) expect(ids(d.elements)).toContain(j.element);
  for (const e of d.enemies) {
    expect(ids(d.elements)).toContain(e.element);
    for (const j of e.jutsu) {
      expect(ids(d.jutsuList)).toContain(j);
      expect(d.getJutsu(j).cp).toBeLessThanOrEqual(e.stats.cp);
    }
  }
  for (const m of d.missions) for (const f of m.enemies) {
    expect(ids(d.enemies)).toContain(f.id);
    expect(f.level).toBeGreaterThanOrEqual(d.getEnemy(f.id).level);
    expect(f.level).toBeLessThanOrEqual(m.levelReq + 2);
  }
  for (const el of d.elements) expect(d.getJutsu(el.starterJutsu)).toMatchObject({ element: el.id, price: 0, levelReq: 1 });
});

it('elements form one closed cycle', () => {
  let id = d.elements[0].id;
  const seen = new Set<string>();
  while (!seen.has(id)) { seen.add(id); id = d.getElement(id).beats; }
  expect(seen.size).toBe(5);
});
