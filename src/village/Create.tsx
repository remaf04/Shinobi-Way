import { useState } from 'react';
import { Backdrop } from '../battle/Backdrop';
import { elements, getElement, getJutsu, getStatus } from '../game/data';
import type { Hair } from '../game/types';
import { Fighter } from '../sprites/Fighter';
import { Icon } from '../sprites/Icons';
import { cleanName, NAME_LENGTH, withElement, type Look, type Save } from '../state/save';
import { playerLook } from '../ui/look';

const HAIR: [Hair, string][] = [['spiky', 'Spiky'], ['ponytail', 'Ponytail'], ['bob', 'Bob'], ['long', 'Long'], ['topknot', 'Topknot'], ['bald', 'Shaved']];
const HAIR_COLORS: [string, string][] = [['#2b2230', 'Black'], ['#6b3f26', 'Brown'], ['#c33a26', 'Red'], ['#f1c232', 'Blond'], ['#e8e2da', 'White'], ['#2478c8', 'Blue'], ['#7a4fd0', 'Violet']];
const SKINS: [string, string][] = [['#fbe0c8', 'Fair'], ['#f2c9a1', 'Light'], ['#d9a27a', 'Tan'], ['#b57a50', 'Brown'], ['#8a5637', 'Deep brown'], ['#5f3a26', 'Dark']];

export function Create({ save, onDone }: { save: Save; onDone: (next: Save) => void }) {
  const [name, setName] = useState(save.name);
  const [look, setLook] = useState<Look>(save.look);
  const [element, setElement] = useState(save.element);
  const [missing, setMissing] = useState(false);
  const el = getElement(element);
  const starter = getJutsu(el.starterJutsu);
  const set = (part: Partial<Look>) => setLook({ ...look, ...part });
  const swatches = (label: string, key: 'hairColor' | 'skin', list: [string, string][]) => (
    <fieldset>
      <legend>{label}</legend>
      <div className="swatches">{list.map(([value, text]) => (
        <button type="button" key={value} style={{ background: value }} aria-pressed={look[key] === value} aria-label={text} onClick={() => set({ [key]: value })} />
      ))}</div>
    </fieldset>
  );

  return (
    <main className="create">
      <div className="portrait">
        <Backdrop />
        <h1>Shinobi Way</h1>
        <Fighter look={playerLook({ ...save, look })} pose="idle" label="Your ninja" />
      </div>
      <form onSubmit={(e) => {
        e.preventDefault();
        const clean = cleanName(name);
        if (!clean) { setMissing(true); document.getElementById('name')?.focus(); return; }
        const base = element === save.element ? save : withElement(save, element);
        onDone({ ...base, name: clean, look, created: true });
      }}>
        <h2>Create your ninja</h2>
        {save.level > 1 && <p className="hint">Your level {save.level}, {save.gold} gold and points carry over.</p>}
        <fieldset>
          <legend><label htmlFor="name">Name</label></legend>
          <input id="name" value={name} maxLength={NAME_LENGTH} autoComplete="off" placeholder="Ren" aria-invalid={missing} aria-describedby="name-error" onChange={(e) => { setName(e.target.value); setMissing(false); }} />
          <p id="name-error" className="error" role="alert">{missing ? 'Give your ninja a name first.' : ''}</p>
        </fieldset>
        <fieldset>
          <legend>Hair</legend>
          <div className="picks">{HAIR.map(([id, text]) => <button type="button" key={id} aria-pressed={look.hair === id} onClick={() => set({ hair: id })}>{text}</button>)}</div>
        </fieldset>
        {swatches('Hair colour', 'hairColor', HAIR_COLORS)}
        {swatches('Skin', 'skin', SKINS)}
        <fieldset>
          <legend>First element</legend>
          <div className="picks elements">{elements.map((e) => (
            <button type="button" key={e.id} aria-pressed={element === e.id} onClick={() => setElement(e.id)}><Icon id={e.id} color={e.color} />{e.name}</button>
          ))}</div>
          <p className="about">
            <b>{starter.name}.</b> {starter.description} Power {starter.power}{starter.status ? `, ${starter.status.chance}% chance of ${getStatus(starter.status.id).name}` : ', the hardest-hitting starter'}.
            {' '}Strong against {getElement(el.beats).name}, weak against {elements.find((x) => x.beats === element)!.name}. This choice is permanent.
          </p>
        </fieldset>
        <button className="big" type="submit">Enter the village</button>
      </form>
    </main>
  );
}
