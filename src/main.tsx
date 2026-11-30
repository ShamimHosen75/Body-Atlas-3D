import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// In development, report registry mistakes (dangling ids, unlicensed "available" models…) early.
if (import.meta.env.DEV) {
  void Promise.all([import('./core/validation'), import('./core/registry'), import('./data/assets'), import('./data/references')]).then(
    ([{ validateRegistry }, { ATLASES, SPECIMENS }, { ASSETS }, { REFERENCES }]) => {
      const issues = validateRegistry({ atlases: ATLASES, specimens: SPECIMENS, assets: ASSETS, references: REFERENCES });
      if (issues.length) console.warn('[BodyAtlas] registry issues', issues);
    },
  );
}
