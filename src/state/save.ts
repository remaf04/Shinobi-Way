import { balance, elements, enemies, getElement, getJutsu, jutsuList, missions, outfits, weapons } from '../game/data';
import { clamp, noAffinity } from '../game/formulas';
import { refundPoints, spentPoints, totalPoints, xpToNext } from '../game/progression';
import { canStudy, type Owner } from '../game/village';
import type { ElementId, Hair } from '../game/types';

const KEY = 'shinobi-way.save';
/** Used while the game was called Lantern Shinobi. Read only when KEY is empty. */
const OLD_KEY = 'lantern-shinobi.save';

export interface Look { skin: string; hair: Hair; hairColor: string }
export interface Save extends Owner {
  version: 2;
  /** False until the player has finished the opening screen. */
  created: boolean;
  look: Look;
  /** Wins per mission id. */
  missionWins: Record<string, number>;
  sandbox: { enemyId: string; speed: 1 | 2 };
}

export const newSave = (): Save => ({
  version: 2, created: false, missionWins: {}, name: '', level: 1, xp: 0, gold: 0, statPoints: 0, element: 'fire', affinity: noAffinity(),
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
  if (!isObject(raw) || (raw.version !== 1 && raw.version !== 2)) return d;
  // Version 1 had no opening screen, so those players see it once and keep their progress.
  const s = { ...d, ...raw, version: 2, created: raw.version === 2 && raw.created === true } as Save;
  for (const k of ['level', 'xp', 'gold', 'statPoints'] as const) s[k] = Number.isFinite(s[k]) ? Math.max(0, Math.floor(s[k])) : d[k];
  s.level = clamp(s.level, 1, balance.maxLevel);
  s.xp = s.level === balance.maxLevel ? 0 : Math.min(s.xp, xpToNext(s.level) - 1);
  s.name = cleanName(s.name);
  if (!s.name) s.created = false;
  if (!known(elements, s.element)) s.element = d.element;
  s.affinity = { ...d.affinity, ...(isObject(raw.affinity) ? raw.affinity : {}) };
  const points = Object.values(s.affinity);
  // Points that do not add up are handed back rather than lost.
  const sane = points.length === elements.length && points.every((n) => Number.isInteger(n) && n >= 0);
  if (!sane || spentPoints(s.affinity) + s.statPoints !== totalPoints(s.level)) Object.assign(s, refundPoints(s));
  s.look = { ...d.look, ...(isObject(raw.look) ? raw.look : {}) };
  s.sandbox = { ...d.sandbox, ...(isObject(raw.sandbox) ? raw.sandbox : {}) };
  const wins = isObject(raw.missionWins) ? raw.missionWins : {};
  s.missionWins = Object.fromEntries(Object.entries(wins).filter(([id, n]) => known(missions, id) && Number.isInteger(n))) as Save['missionWins'];
  if (!known(enemies, s.sandbox.enemyId)) s.sandbox.enemyId = d.sandbox.enemyId;
  if (s.sandbox.speed !== 2) s.sandbox.speed = 1;
  const ids = (v: unknown, list: { id: string }[]) => (Array.isArray(v) ? v.filter((id) => known(list, id)) : []);
  const starter = getElement(s.element).starterJutsu;
  const studied = (v: unknown) => [...new Set(ids(v, jutsuList))].filter((id) => canStudy(s, getJutsu(id)));
  s.learnedJutsu = [...new Set([starter, ...studied(s.learnedJutsu)])];
  s.equippedJutsu = studied(s.equippedJutsu).filter((id) => s.learnedJutsu.includes(id)).slice(0, balance.maxEquippedJutsu);
  if (!s.equippedJutsu.length) s.equippedJutsu = [starter];
  if (!known(weapons, s.weapon)) s.weapon = d.weapon;
  if (!known(outfits, s.outfit)) s.outfit = d.outfit;
  s.ownedWeapons = [...new Set([...ids(s.ownedWeapons, weapons), s.weapon])];
  s.ownedOutfits = [...new Set([...ids(s.ownedOutfits, outfits), s.outfit])];
  return s;
}

export function loadSave(): Save {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY) ?? localStorage.getItem(OLD_KEY) ?? 'null'));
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

/** The first element decides the starter jutsu and which jutsu the academy teaches. */
export function withElement(save: Save, element: ElementId): Save {
  const starter = getElement(element).starterJutsu;
  return { ...save, element, equippedJutsu: [starter], learnedJutsu: [starter] };
}

export const NAME_LENGTH = 14;
export const cleanName = (name: unknown) => (typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, NAME_LENGTH).trim() : '');
