import { elements } from '../game/data';
import type { Enemy, Reward } from '../game/types';
import type { Save } from '../state/save';
import { Modal } from './Modal';
import { AffinityList, StatList, XpBar } from './Progress';

export interface Result { won: boolean; foe: Enemy; reward: Reward; before: Save; after: Save }

export function ResultModal({ result, save, onChange, onAgain, onClose }: {
  result: Result; save: Save; onChange: (next: Save) => void; onAgain: () => void; onClose: () => void;
}) {
  const { won, foe, reward, before, after } = result;
  const levelled = after.level > before.level;
  return (
    <Modal title={won ? 'Victory' : 'Defeat'} tone={won ? 'won' : 'lost'} onClose={onClose}>
      {won
        ? <p className="gains">{foe.name} is beaten. <b>+{reward.xp} XP</b> <b>+{reward.gold} gold</b></p>
        : <p className="gains">{foe.name} wins this one. You lose nothing.</p>}
      <XpBar save={save} />
      {levelled && (
        <section>
          <h3>Level up! You are now level {after.level}</h3>
          <StatList save={after} before={before} />
        </section>
      )}
      {save.statPoints > 0 || levelled
        ? <AffinityList save={save} onChange={onChange} />
        : !won && <p>Cast on the turns your jutsu is ready, and charge while it cools down. {elements.find((e) => e.beats === foe.element)?.name} is strong against {foe.name}.</p>}
      <div className="modal-actions"><button type="button" className="primary" onClick={onAgain}>Fight again</button></div>
    </Modal>
  );
}
