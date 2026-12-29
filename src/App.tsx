import { useEffect, useState } from 'react';
import { BattleScreen } from './battle/BattleScreen';
import { getEnemy } from './game/data';
import { enemyLevel } from './game/formulas';
import { gainReward } from './game/progression';
import type { Fight, Mission } from './game/types';
import { missionReward } from './game/village';
import { Icon } from './sprites/Icons';
import { loadSave, newSave, writeSave, type Save } from './state/save';
import { ResultModal, type Result } from './ui/ResultModal';
import { Academy } from './village/Academy';
import { Create } from './village/Create';
import { Missions } from './village/Missions';
import { Shop } from './village/Shop';
import { Training } from './village/Training';
import { Village } from './village/Village';

const PLACES = { village: 'Village', missions: 'Missions', shop: 'Shop', academy: 'Academy', training: 'Training' } as const;
type Place = keyof typeof PLACES;
const placeNow = (): Place => {
  const id = location.hash.slice(1);
  return id in PLACES ? (id as Place) : 'village';
};

/** A battle in progress. `mission` is null when sparring. */
interface Battle { run: number; title: string; fights: Fight[]; mission: Mission | null }

export function App() {
  const [save, setSave] = useState<Save>(loadSave);
  const [place, setPlace] = useState<Place>(placeNow);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    const go = () => { setPlace(placeNow()); setBattle(null); setResult(null); }; // the Back button also leaves a battle
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [place, battle?.run]);

  const keep = (next: Save) => { setSave(next); writeSave(next); };
  const start = (b: Omit<Battle, 'run'>) => { setResult(null); setBattle((old) => ({ ...b, run: (old?.run ?? 0) + 1 })); };
  const leave = () => { setBattle(null); setResult(null); };

  if (!save.created) return <Create save={save} onDone={(next) => { keep(next); location.hash = 'village'; }} />;

  if (battle) {
    const { mission, title, fights } = battle;
    const onEnd = (won: boolean) => {
      const reward = won && mission ? missionReward(mission) : null;
      const after = reward && mission
        ? { ...gainReward(save, reward), missionWins: { ...save.missionWins, [mission.id]: (save.missionWins[mission.id] ?? 0) + 1 } }
        : save;
      if (reward) keep(after);
      setResult({ won, title, fights, reward, before: save, after });
    };
    return (
      <>
        <BattleScreen key={battle.run} save={save} title={title} fights={fights} covered={result !== null} onEnd={onEnd} onLeave={leave}
          onSpeed={() => keep({ ...save, sandbox: { ...save.sandbox, speed: save.sandbox.speed === 1 ? 2 : 1 } })} />
        {result && <ResultModal result={result} save={save} onChange={keep} onAgain={() => start(battle)} onLeave={leave} />}
      </>
    );
  }

  return (
    <main>
      <header className="top">
        <h1>Shinobi Way</h1>
        <nav aria-label="Village">
          {(Object.keys(PLACES) as Place[]).map((id) => <a key={id} href={`#${id}`} aria-current={place === id ? 'page' : undefined}>{PLACES[id]}</a>)}
        </nav>
        <p className="purse"><span>{save.name}, Lv {save.level}</span><b><Icon id="gold" color="#ffd23f" />{save.gold}</b></p>
      </header>
      {place === 'village' && <Village save={save} />}
      {place === 'missions' && <Missions save={save} onStart={(m) => start({ mission: m, title: m.name, fights: m.enemies })} />}
      {place === 'shop' && <Shop save={save} onChange={keep} />}
      {place === 'academy' && <Academy save={save} onChange={keep} />}
      {place === 'training' && <Training save={save} onChange={keep}
        onSpar={(id) => start({ mission: null, title: 'Sparring', fights: [{ id, level: enemyLevel(getEnemy(id), save.level) }] })}
        onStartOver={() => keep(newSave())} />}
    </main>
  );
}
