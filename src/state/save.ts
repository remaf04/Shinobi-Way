import { elements, enemies, getElement, jutsuList, outfits, weapons } from '../game/data';
import { noAffinity, type PlayerBuild } from '../game/formulas';
import type { ElementId, Hair } from '../game/types';

const KEY = 'lantern-shinobi.save';

export interface Save extends PlayerBuild {
  version: 1;
  xp: number; gold: number; statPoints: number;
  learnedJutsu: string[]; ownedWeapons: string[]; ownedOutfits: string[];
  look: { skin: string; hair: Hair; hairColor: string };
  sandbox: { enemyId: string; speed: 1 | 2 };
}

export const newSave = (): Save => ({
  version: 1, name: 'Ren', level: 1, xp: 0, gold: 0, statPoints: 0, element: 'fire', affinity: noAffinity(),
  learnedJutsu: ['ember_fan'], equippedJutsu: ['ember_fan'],
  ownedWeapons: ['training_kunai'], weapon: 'training_kunai',
  ownedOutfits: ['academy_wrap'], outfit: 'academy_wrap',
  look: { skin: '#f2c9a1', hair: 'spiky', hairColor: '#2b2230' },
  sandbox: { enemyId: 'road_bandit', speed: 1 },
});

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const known = (list: { id: string }[], id: unknown) => list.some((x) => x.id === id);

/** Fills gaps from the defaults and drops ids that no longer exist (spec 12). */
export function normalize(raw: unknown): Save {
  const d = newSave();
  if (!isObject(raw) || raw.version !== 1) return d;
  const s = { ...d, ...raw } as Save;
  for (const k of ['level', 'xp', 'gold', 'statPoints'] as const) if (!Number.isFinite(s[k])) s[k] = d[k];
  if (typeof s.name !== 'string') s.name = d.name;
  if (!known(elements, s.element)) s.element = d.element;
  s.affinity = { ...d.affinity, ...(isObject(raw.affinity) ? raw.affinity : {}) };
  s.look = { ...d.look, ...(isObject(raw.look) ? raw.look : {}) };
  s.sandbox = { ...d.sandbox, ...(isObject(raw.sandbox) ? raw.sandbox : {}) };
  if (!known(enemies, s.sandbox.enemyId)) s.sandbox.enemyId = d.sandbox.enemyId;
  if (s.sandbox.speed !== 2) s.sandbox.speed = 1;
  const ids = (v: unknown, list: { id: string }[]) => (Array.isArray(v) ? v.filter((id) => known(list, id)) : []);
  const starter = getElement(s.element).starterJutsu;
  s.learnedJutsu = ids(s.learnedJutsu, jutsuList);
  s.equippedJutsu = ids(s.equippedJutsu, jutsuList);
  if (!s.equippedJutsu.length) s.equippedJutsu = [starter];
  s.learnedJutsu = [...new Set([...s.learnedJutsu, ...s.equippedJutsu])];
  if (!known(weapons, s.weapon)) s.weapon = d.weapon;
  if (!known(outfits, s.outfit)) s.outfit = d.outfit;
  s.ownedWeapons = [...new Set([...ids(s.ownedWeapons, weapons), s.weapon])];
  s.ownedOutfits = [...new Set([...ids(s.ownedOutfits, outfits), s.outfit])];
  return s;
}

export function loadSave(): Save {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return newSave();
  }
}

export function writeSave(save: Save) {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage is blocked or full. The game still works for this visit.
  }
}

/** Sandbox only: switching element swaps in that element's starter jutsu. */
export function withElement(save: Save, element: ElementId): Save {
  const starter = getElement(element).starterJutsu;
  return { ...save, element, equippedJutsu: [starter], learnedJutsu: [...new Set([...save.learnedJutsu, starter])] };
}
