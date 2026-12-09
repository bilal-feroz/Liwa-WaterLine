import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// The shared styles come first, so a component's own rule wins a tie with them.
import './styles/tokens.css';
import './styles/base.css';
import './styles/controls.css';
import './styles/page.css';
import { App } from './App';
import { appStore } from './state/appState';
import { startSaving } from './state/persist';

// Pick up the block record and pump log left in this browser, if any.
startSaving(appStore);

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
