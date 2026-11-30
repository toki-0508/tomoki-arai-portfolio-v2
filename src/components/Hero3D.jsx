import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Icon } from './Icon.jsx';
import { asset } from '../asset.js';
import { t } from '../content/copy.js';
import { C } from '../editor/index.jsx';

// Three.js 本体(約590KB)はここで初めて読み込む。
// さらに、ページの初回表示が終わってブラウザが空いてから読み込みを始める
// (見出しなどの表示を Three.js の解析で遅らせないため)。
const LazyCanvas = lazy(() => import('./Hero3DCanvas.jsx'));

function useWhenIdle(timeout = 1200) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(() => setIdle(true), { timeout });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setIdle(true), 200);
    return () => window.clearTimeout(id);
  }, [timeout]);
  return idle;
}

export function Hero3D() {
  const loadCanvas = useWhenIdle();
  const [interactive, setInteractive] = useState(false);
  const controller = useRef(null);
  const [rotating, setRotating] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setRotating(!media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  return (
    <figure className={`hero-visual${interactive ? ' is-interactive' : ''}`}>
      {!interactive && (
        <img className="hero-poster" src={asset('/images/desk-mouse-poster.webp')} alt={t('home.hero3d.alt')} width="800" height="800" />
      )}
      {loadCanvas && <Suspense fallback={null}><LazyCanvas onReady={setInteractive} controller={controller} rotating={rotating} /></Suspense>}
      <figcaption className="intro-caption hero-caption">
        <span><C k="home.hero3d.caption" /></span>
        <span className="model-meta"><C k="home.hero3d.tool" />{interactive && <> / <C k="home.hero3d.dragHint" /></>}</span>
      </figcaption>
      {interactive && <div className="model-controls">
        <button type="button" aria-label={t('home.hero3d.zoomOut')} title={t('home.hero3d.zoomOut')} onClick={() => controller.current?.zoom(1.15)}><Icon.Minus /></button>
        <button type="button" aria-label={t('home.hero3d.zoomIn')} title={t('home.hero3d.zoomIn')} onClick={() => controller.current?.zoom(1 / 1.15)}><Icon.Plus /></button>
        <button type="button" aria-label={t(rotating ? 'home.hero3d.pause' : 'home.hero3d.play')} title={t(rotating ? 'home.hero3d.pause' : 'home.hero3d.play')} onClick={() => setRotating(!rotating)}>{rotating ? <Icon.Pause /> : <Icon.Play />}</button>
      </div>}
    </figure>
  );
}
