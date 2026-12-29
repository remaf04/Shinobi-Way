import type { ReactNode } from 'react';
import type { ElementId } from '../game/types';

const GLYPHS: Record<ElementId | 'attack' | 'charge' | 'body' | 'gold' | 'lock', ReactNode> = {
  fire: <path d="M25 4 C28 14 40 18 40 31 C40 40 33 46 24 46 C15 46 8 40 8 31 C8 24 13 20 14 13 C19 16 20 20 20 24 C25 19 26 12 25 4 Z" />,
  water: <path d="M24 3 C32 16 40 23 40 32 C40 41 33 46 24 46 C15 46 8 41 8 32 C8 23 16 16 24 3 Z M16 32 C16 37 20 40 24 40" />,
  wind: <path d="M4 18 H28 C36 18 36 7 28 7 C24 7 22 9 22 12 M4 27 H38 C47 27 46 39 37 39 C33 39 31 37 31 34 M4 36 H20 C27 36 27 45 20 45" fill="none" strokeWidth="5" />,
  lightning: <path d="M28 2 L8 28 H21 L17 46 L40 18 H26 Z" />,
  earth: <path d="M4 42 L17 14 L25 26 L31 18 L45 42 Z M13 23 L18 28 L22 22" />,
  attack: <path d="M43 4 L20 28 M43 4 L41 15 L24 32 L16 24 L33 7 Z M11 23 L25 37 M17 31 L6 42" strokeWidth="4" />,
  body: <path d="M10 20 C10 14 16 14 17 18 V12 C17 6 24 6 24 12 C24 7 31 7 31 13 C32 9 38 10 38 16 V30 C38 40 32 45 23 45 C14 45 9 38 10 30 Z M17 18 V26 M24 12 V25 M31 13 V26" />,
  gold: <><circle cx="24" cy="24" r="19" /><rect x="17" y="17" width="14" height="14" fill="#1b1720" /></>,
  lock: <path d="M10 22 H38 V44 H10 Z M15 22 V15 C15 3 33 3 33 15 V22" />,
  charge: <path d="M24 5 L30 18 L43 24 L30 30 L24 43 L18 30 L5 24 L18 18 Z" />,
};

export type IconId = keyof typeof GLYPHS;
export const Icon = ({ id, color, className }: { id: IconId; color: string; className?: string }) => (
  <svg className={className} viewBox="0 0 48 48" fill={color} stroke="#1b1720" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    {GLYPHS[id]}
  </svg>
);
