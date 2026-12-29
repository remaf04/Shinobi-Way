import { getOutfit, getWeapon } from '../game/data';
import type { SpriteLook } from '../game/types';
import type { Save } from '../state/save';

/** How the player's ninja is drawn. Pass ids to preview gear that is not equipped. */
export const playerLook = (save: Save, weapon = save.weapon, outfit = save.outfit): SpriteLook => ({
  ...getOutfit(outfit).sprite, ...save.look, face: 'plain', weapon: getWeapon(weapon).sprite, scale: 1,
});
