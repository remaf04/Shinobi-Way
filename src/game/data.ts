import balanceJson from '../data/balance.json';
import elementsJson from '../data/elements.json';
import enemiesJson from '../data/enemies.json';
import jutsuJson from '../data/jutsu.json';
import missionsJson from '../data/missions.json';
import outfitsJson from '../data/outfits.json';
import statusesJson from '../data/statuses.json';
import weaponsJson from '../data/weapons.json';
import type { ElementDef, Enemy, Jutsu, Mission, Outfit, StatusDef, Weapon } from './types';

export const balance = balanceJson;
export const elements = elementsJson as ElementDef[];
export const statuses = statusesJson as StatusDef[];
export const jutsuList = jutsuJson as Jutsu[];
export const weapons = weaponsJson as Weapon[];
export const outfits = outfitsJson as Outfit[];
export const enemies = enemiesJson as Enemy[];
export const missions = missionsJson as Mission[];

function lookup<T extends { id: string }>(kind: string, list: T[]) {
  const map = new Map(list.map((item) => [item.id, item]));
  return (id: string): T => {
    const item = map.get(id);
    if (!item) throw new Error(`Unknown ${kind}: ${id}`);
    return item;
  };
}

export const getElement = lookup('element', elements);
export const getStatus = lookup('status', statuses);
export const getJutsu = lookup('jutsu', jutsuList);
export const getWeapon = lookup('weapon', weapons);
export const getOutfit = lookup('outfit', outfits);
export const getMission = lookup('mission', missions);
export const getEnemy = lookup('enemy', enemies);
