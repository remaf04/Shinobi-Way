import { elements, getEnemy } from '../game/data';
import type { Enemy, Fight, Reward } from '../game/types';
import type { Save } from '../state/save';
import { Modal } from './Modal';
import { AffinityList, StatList, XpBar } from './Progress';

export interface Result { won: boolean; title: string; fights: Fight[]; reward: Reward | null; before: Save; after: Save }

const listed = (names: string[]) => [...new Set(names)].join(' and ');

export function ResultModal({ result, save, onChange, onAgain, onLeave }: {
  result: Result; save: Save; onChange: (next: Save) => void; onAgain: () => void; onLeave: () => void;
}) {
  const { won, title, fights, reward, before, after } = result;
  const levelled = after.level > before.level;
  const foes: Enemy[] = fights.map((f) => getEnemy(f.id));
  const last = foes[foes.length - 1];
  return (
    <Modal title={won ? 'Victory' : 'Defeat'} tone={won ? 'won' : 'lost'} onClose={onLeave}>
      {won
        ? <p className="gains">{listed(foes.map((f) => f.name))} beaten. {reward ? <><b>+{reward.xp} XP</b> <b>+{reward.gold} gold</b></> : 'Sparring pays nothing, but now you know.'}</p>
        : <p className="gains">{title} got the better of you. You lose nothing.</p>}
      {reward && <XpBar save={save} />}
      {levelled && (
        <section>
          <h3>Level up! You are now level {after.level}</h3>
          <StatList save={after} before={before} />
        </section>
      )}
      {!won && <p>{last.name} is a {elements.find((e) => e.id === last.element)?.name} fighter, so {elements.find((e) => e.beats === last.element)?.name} jutsu hit hard and {elements.find((e) => e.id === last.element)!.beats} jutsu hit weakly. New gear, a new jutsu or an easier mission can close the gap.</p>}
      {save.statPoints > 0 || levelled ? <AffinityList save={save} onChange={onChange} /> : null}
      <div className="modal-actions">
        <button type="button" className={won ? 'primary' : ''} onClick={onLeave}>{reward || !won ? 'Leave' : 'Back to the yard'}</button>
        <button type="button" className={won ? '' : 'primary'} onClick={onAgain}>{won ? 'Fight again' : 'Try again'}</button>
      </div>
    </Modal>
  );
}
