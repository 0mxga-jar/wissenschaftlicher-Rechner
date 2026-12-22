import { render } from 'preact';
import './styles/fonts.css';
import './styles/base.css';
import './styles/math.css';
import './styles/panels.css';
import { App } from './ui/App';
import { app, loadState, applyTheme, toast, update } from './ui/state';
import { isNativeApp } from './ui/native';
import { installKeyboard, installTapGuard } from './ui/input';
import './modes';

loadState();
applyTheme();
installKeyboard();
installTapGuard();
render(<App />, document.getElementById('app')!);

// Zurück-Taste der Android-App: offenen Dialog schließen
window.rechenwerkBack = () => {
  if (!app.overlay) return false;
  app.overlay = null;
  update();
  return true;
};

// iOS Safari aktiviert :active-Zustände nur, wenn ein Touch-Listener registriert ist
document.addEventListener('touchstart', () => undefined, { passive: true });

// Service Worker nur im Produktions-Build registrieren (Offline-Betrieb); die App bringt alle Dateien selbst mit
if (!isNativeApp() && 'serviceWorker' in navigator && import.meta.env.PROD) {
  const hadController = !!navigator.serviceWorker.controller;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      /* z. B. bei file://-Aufruf – App läuft trotzdem */
    });
  });
  // Neue Version wurde im Hintergrund installiert
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) toast('Update installiert – beim nächsten Start aktiv.');
  });
}

for (const t of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'mousedown', 'click'])
  window.addEventListener(
    t,
    (e) =>
      console.log(
        'TAPLOG',
        t,
        (e as UIEvent).detail,
        (e as PointerEvent).pointerType,
        (e.target as Element).outerHTML?.slice(0, 90),
        Math.round(e.timeStamp),
        Math.round(performance.now()),
      ),
    true,
  );
