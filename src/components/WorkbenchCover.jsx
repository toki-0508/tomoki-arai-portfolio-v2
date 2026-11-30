import { useEffect, useRef, useState } from 'react';
import { asset } from '../asset.js';
import { t } from '../content/copy.js';
import { downloadById, workById } from '../content/loader.js';
import { PROFILE } from '../content/site.js';
import { C, F, S } from '../editor/index.jsx';
import { Hero3D } from './Hero3D.jsx';
import { Icon } from './Icon.jsx';
import { Link } from './ui.jsx';
import './workbench.css';

// Image-space coordinates are emitted by scripts/art/render-workbench.py.
const EXHIBITS = [
  { key: 'A', workId: 'mtools', x: 31.7, y: 34.3 },
  { key: 'B', workId: 'ai-kata', x: 51.6, y: 27.5 },
  { key: 'C', x: 55.6, y: 40.9 },
].map(exhibit => ({ ...exhibit, work: workById(exhibit.workId) }))
  .filter(exhibit => !exhibit.workId || exhibit.work);

function MouseInspector({ onClose }) {
  const dialog = useRef(null);
  const download = downloadById('mouse-model');
  const close = () => {
    dialog.current.close();
    onClose();
  };
  useEffect(() => {
    const element = dialog.current;
    const previous = document.body.style.overflow;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      element.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog ref={dialog} className="desk-inspector" aria-labelledby="inspector-title"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}>
      <div className="inspector-inner">
        <header>
          <h2 id="inspector-title"><C k="home.desk.mouse" /></h2>
          <button className="icon-btn" type="button" autoFocus onClick={close} aria-label={t('common.lightbox.close')}><Icon.Close /></button>
        </header>
        <Hero3D />
        {download?.file && <footer>
          <span>{['GLB', download.size].filter(Boolean).join(' / ')}</span>
          <a href={download.file} download className="text-link"><Icon.Download width={16} height={16} /><C k="common.download.button" /></a>
        </footer>}
      </div>
    </dialog>
  );
}

function ExhibitControl({ exhibit, onInspect, children, ...props }) {
  return exhibit.work
    ? <Link to={`/works/${exhibit.work.id}`} {...props}>{children}</Link>
    : <button type="button" aria-haspopup="dialog" onClick={onInspect} {...props}>{children}</button>;
}

export function WorkbenchCover() {
  const [active, setActive] = useState(null);
  const [inspecting, setInspecting] = useState(false);
  const opener = useRef(null);
  const exhibitProps = exhibit => ({
    exhibit,
    onInspect: event => {
      opener.current = event.currentTarget;
      setInspecting(true);
    },
    onPointerEnter: () => setActive(exhibit.key),
    onPointerLeave: () => setActive(null),
    onFocus: () => setActive(exhibit.key),
    onBlur: () => setActive(null),
    'data-active': exhibit.key === active || undefined,
  });
  return (
    <section className="workbench" aria-labelledby="desk-title">
      <header className="wrap desk-masthead">
        <div>
          <p className="desk-byline"><C k="home.hero.eyebrow" vars={{nameEn: PROFILE.nameEn}} /></p>
          <h1 id="desk-title" lang="en"><C k="home.hero.title" /><i aria-hidden="true">.</i></h1>
        </div>
        <div className="desk-introduction">
          <p className="desk-signature"><C k="home.desk.caption" vars={{nameJa: PROFILE.nameJa}} /></p>
          <p><C k="home.hero.lead" /></p>
          <Link className="text-link" to="/about"><C k="home.hero.profileLink" /></Link>
        </div>
      </header>

      <div className="desk-exhibition">
        <div className="wrap desk-layout">
          <div className="desk-index">
            <h2><C k="home.desk.contents" /></h2>
            <ul>
              {EXHIBITS.map(exhibit => (
                <li key={exhibit.key}>
                  <ExhibitControl {...exhibitProps(exhibit)} className="desk-index-entry">
                    <span className="desk-ref" aria-hidden="true">{exhibit.key}</span>
                    <span className="desk-entry-copy">
                      <strong>{exhibit.work ? <F item={exhibit.work} field="name" /> : <C k="home.desk.mouse" />}</strong>
                      <small>{exhibit.work ? <><span className="desk-entry-category">{exhibit.work.categoryLabel} / </span>{exhibit.work.tags[0] || exhibit.work.categoryLabel}</> : <><span className="desk-entry-category">3D / </span>Blender</>}</small>
                    </span>
                    {exhibit.work ? <Icon.Arrow /> : <Icon.Box />}
                  </ExhibitControl>
                </li>
              ))}
            </ul>
          </div>
          <div className="desk-art">
            <img className="desk-render" src={asset('/images/workbench.webp')} width="1440" height="1080" fetchPriority="high" alt={t('home.desk.alt')} />
            {EXHIBITS.map(exhibit => (
              <ExhibitControl key={exhibit.key} {...exhibitProps(exhibit)}
                className={`desk-pin pin-${exhibit.key}`}
                style={{'--pin-x': `${exhibit.x}%`, '--pin-y': `${exhibit.y}%`}}
                aria-label={exhibit.work?.name || t('home.desk.mouse')}>
                <span>{exhibit.key}</span>
              </ExhibitControl>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap desk-imprint">
        <span><S path="PROFILE.tagline" /></span>
        <nav aria-label={t('home.desk.contents')}>
          <Link to="/works"><C k="home.hero.worksButton" /></Link>
          <Link to="/about?section=skills" className="tree-shortcut"><Icon.Chip width={16} height={16} /><C k="about.skills.link" /></Link>
        </nav>
      </div>
      {inspecting && <MouseInspector onClose={() => {
        setInspecting(false);
        opener.current?.focus({preventScroll: true});
      }} />}
    </section>
  );
}
