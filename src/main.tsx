import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BattleScreen } from './battle/BattleScreen';
import './styles.css';

createRoot(document.getElementById('root')!).render(<StrictMode><BattleScreen /></StrictMode>);
