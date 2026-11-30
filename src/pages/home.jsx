import { Fragment } from 'react';
import { Icon } from '../components/Icon.jsx';
import { WorkbenchCover } from '../components/WorkbenchCover.jsx';
import { WorkCard } from '../components/WorkCard.jsx';
import { WorkIndex } from '../components/WorkIndex.jsx';
import { DownloadRow } from '../components/DownloadRow.jsx';
import { Link, SectionHead } from '../components/ui.jsx';
import { DOWNLOADS, WORKS, featuredWorks } from '../content/loader.js';
import { C } from '../editor/index.jsx';

export function HomePage() {
  const featured = featuredWorks(3);
  const others = WORKS.filter((work) => !featured.includes(work));
  return (
    <Fragment>
      <WorkbenchCover />

      {featured.length > 0 && (
        <section className="section showcase-section">
          <div className="wrap">
            <SectionHead
              eyebrow={<C k="home.featured.eyebrow" />}
              title={<C k="home.featured.title" />}
              link={{ to: '/works', label: <C k="home.featured.link" /> }}
            />
            <div className="card-grid showcase-grid">
              {featured.map((work) => (
                <WorkCard key={work.id} work={work} featured />
              ))}
            </div>
          </div>
        </section>
      )}

      {others.length > 0 && (
        <section className="section section-flush">
          <div className="wrap">
            <SectionHead
              eyebrow={<C k="home.more.eyebrow" />}
              title={<C k="home.more.title" />}
              link={{ to: '/works', label: <C k="home.more.link" /> }}
            />
            <WorkIndex works={others.slice(0, 5)} />
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <SectionHead
            eyebrow={<C k="home.downloads.eyebrow" />}
            title={<C k="home.downloads.title" />}
            link={{ to: '/downloads', label: <C k="home.downloads.link" /> }}
          />
          <div className="dl-list">
            {DOWNLOADS.slice(0, 3).map((file) => <DownloadRow key={file.id} file={file} compact />)}
          </div>
        </div>
      </section>

      <section className="section section-flush">
        <div className="wrap">
          <div className="cta">
            <div>
              <h2 className="section-title"><C k="home.cta.title" /></h2>
              <p><C k="home.cta.text" /></p>
            </div>
            <Link to="/contact" className="btn btn-primary">
              <C k="home.cta.button" />
              <Icon.Arrow width={16} height={16} />
            </Link>
          </div>
        </div>
      </section>
    </Fragment>
  );
}
