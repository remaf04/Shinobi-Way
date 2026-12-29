export type ElementId = 'fire' | 'water' | 'wind' | 'lightning' | 'earth';
export type StatusId = 'burn' | 'bleed' | 'drain' | 'stun';
export type Side = 'player' | 'enemy';
export type Affinity = Record<ElementId, number>;

export interface StatusChance { id: StatusId; chance: number }
export interface ElementDef { id: ElementId; name: string; color: string; light: string; beats: ElementId; starterJutsu: string }
export interface StatusDef {
  id: StatusId; name: string; turns: number; color: string; description: string;
  effect: 'damage' | 'cpLoss' | 'skip'; basis: 'maxHp' | 'hitDamage' | 'maxCp' | 'none'; pct: number;
}
export interface Jutsu {
  id: string; name: string; element: ElementId | null; rank: number; levelReq: number; price: number;
  power: number; cp: number; cooldown: number; status: StatusChance | null; fx: 'projectile'; description: string;
}
export type WeaponShape = 'kunai' | 'blade' | 'katana' | 'sickle' | 'club' | 'staff';
export interface WeaponSprite { shape: WeaponShape; color: string }
export interface Weapon {
  id: string; name: string; levelReq: number; price: number; attack: number; agility: number; crit: number;
  status: StatusChance | null; sprite: WeaponSprite;
}
export interface OutfitSprite { main: string; trim: string; sash: string }
export interface Outfit {
  id: string; name: string; levelReq: number; price: number; defense: number; hp: number; cp: number;
  agility: number; dodge: number; sprite: OutfitSprite;
}
export type Hair = 'spiky' | 'topknot' | 'bald' | 'long' | 'straw' | 'horns' | 'ponytail' | 'bob';
export type Face = 'plain' | 'mask' | 'stitched' | 'beads' | 'calm' | 'oni';
export interface SpriteLook extends OutfitSprite {
  skin: string; hair: Hair; hairColor: string; face: Face; weapon: WeaponSprite; scale: number;
}
export interface Reward { xp: number; gold: number }
export interface Enemy {
  id: string; name: string; level: number; boss: boolean; element: ElementId;
  stats: { hp: number; cp: number; attack: number; defense: number; agility: number; crit: number; dodge: number };
  jutsu: string[]; weaponStatus: StatusChance | null; ai: { jutsuChance: number; chargeChance: number };
  reward: Reward; sprite: SpriteLook;
}
/** One opponent, and the level it is fought at. */
export interface Fight { id: string; level: number }
export interface Mission {
  id: string; name: string; grade: string; levelReq: number; enemies: Fight[]; reward: Reward; description: string;
}

export interface ActiveStatus { id: StatusId; turns: number; amount: number }
export interface Combatant {
  side: Side; name: string; level: number; element: ElementId;
  maxHp: number; maxCp: number; attack: number; defense: number; agility: number; crit: number; dodge: number;
  /** Percent bonuses: all direct hits, jutsu only, and extra crit damage. */
  damageBonus: number; jutsuBonus: number; critBonus: number; affinity: Affinity;
  jutsu: string[]; weaponStatus: StatusChance | null; ai: Enemy['ai'] | null;
  hp: number; cp: number; gauge: number; statuses: ActiveStatus[]; cooldowns: Record<string, number>; stunWard: boolean;
}

export type Action = { type: 'attack' } | { type: 'jutsu'; jutsuId: string } | { type: 'charge' };
export type Phase = 'turnStart' | 'playerInput' | 'enemyInput' | 'won' | 'lost';

export interface BattleState {
  phase: Phase; turn: number; active: Side; rng: number;
  player: Combatant; enemy: Combatant;
}

export type EventBody =
  | { type: 'turn'; side: Side }
  | { type: 'tick'; side: Side; status: StatusId; amount: number }
  | { type: 'expire'; side: Side; status: StatusId }
  | { type: 'stunned'; side: Side }
  | { type: 'use'; side: Side; action: Action }
  | { type: 'charge'; side: Side; amount: number }
  | { type: 'dodge'; side: Side }
  | { type: 'hit'; side: Side; amount: number; crit: boolean; matchup: number }
  | { type: 'status'; side: Side; status: StatusId }
  | { type: 'resist'; side: Side; status: StatusId }
  | { type: 'ko'; side: Side };

/** `side` is whoever the event happens to. The snapshot is taken just after it. */
export type BattleEvent = EventBody & { player: Combatant; enemy: Combatant };
export interface Step { state: BattleState; events: BattleEvent[] }
