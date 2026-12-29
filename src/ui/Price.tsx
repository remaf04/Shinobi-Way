import type { buyBlocked } from '../game/village';
import { Icon } from '../sprites/Icons';
import type { Save } from '../state/save';

export function Price({ save, item, blocked, verb = 'Buy', onBuy }: {
  save: Save; item: { name: string; price: number; levelReq: number }; blocked: ReturnType<typeof buyBlocked>; verb?: string; onBuy: () => void;
}) {
  if (blocked === 'level') return <span className="need"><Icon id="lock" color="#cfc4cc" />Level {item.levelReq}</span>;
  return (
    <span className="price">
      <button type="button" className="go" disabled={blocked !== null} onClick={onBuy} aria-label={`${verb} ${item.name} for ${item.price} gold`}>
        {verb} <Icon id="gold" color="#ffd23f" />{item.price}
      </button>
      {blocked === 'gold' && <small>{item.price - save.gold} gold short</small>}
    </span>
  );
}
