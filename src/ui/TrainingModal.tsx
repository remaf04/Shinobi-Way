import { useState } from 'react';
import { refundPoints, spentPoints } from '../game/progression';
import { newSave, type Save } from '../state/save';
import { Modal } from './Modal';
import { AffinityList, StatList, XpBar } from './Progress';

export function TrainingModal({ save, inBattle, onChange, onStartOver, onClose }: {
  save: Save; inBattle: boolean; onChange: (next: Save) => void; onStartOver: (fresh: Save) => void; onClose: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <Modal title="Training" tone="plain" onClose={onClose}>
      <XpBar save={save} />
      <p>{save.gold} gold{inBattle ? '. Changes apply from the next battle.' : ''}</p>
      <AffinityList save={save} onChange={onChange} />
      <section><h3>Stats</h3><StatList save={save} /></section>
      <div className="modal-actions">
        {confirming ? (
          <>
            <p>Erase your level, gold and points?</p>
            <button type="button" className="danger" onClick={() => onStartOver({ ...newSave(), sandbox: save.sandbox })}>Erase progress</button>
            <button type="button" onClick={() => setConfirming(false)}>Keep it</button>
          </>
        ) : (
          <>
            <button type="button" disabled={spentPoints(save.affinity) === 0} onClick={() => onChange(refundPoints(save))}>Refund points</button>
            <button type="button" onClick={() => setConfirming(true)}>Start over</button>
          </>
        )}
      </div>
    </Modal>
  );
}
