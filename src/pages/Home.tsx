import { Icon } from '../components/Icon'
import { Hero, StudioIcon } from '../components/Studio'
import { WorkCard } from '../components/WorkCard'
import { visibleSections, works } from '../data/catalog'

function Heading({ id, title }: { id: string; title: string }) {
  return <div className="section-heading">
    <h2 id={id}><Icon name="spark" />{title}<Icon name="spark" /></h2>
  </div>
}

export function AllWorks() {
  return <section className="home-section" id="all"><Heading id="all-title" title="すべての作品" />
    <div className="work-grid">{works.map(work=><WorkCard key={work.id} work={work}/>)}</div>
  </section>
}

export function Home({ motion }: { motion: boolean }) {
  return <>
    <Hero motion={motion} video={import.meta.env.VITE_HERO_VIDEO} />
    <section className="home-section" id="categories" aria-labelledby="category-title">
      <Heading id="category-title" title="カテゴリー" />
      <div className="category-grid">
        {visibleSections.map(section => <a key={section.id} href={'#/' + section.id}
          className="category-card" data-theme={section.id}>
          <StudioIcon id={section.id} />
          <span className="category-title">{section.name}</span>
          <span className="category-chevron"><Icon name="chevron" /></span>
        </a>)}
      </div>
    </section>
    {works.length > 0 && <section className="home-section" id="latest" data-columns={location.search === '?latest=3' ? 3 : 2} aria-labelledby="latest-title">
      <Heading id="latest-title" title="新着作品" />
      {works.every(work => work.sample) && <p className="section-note">表示中の作品はサンプルです</p>}
      <div className="work-grid">{works.slice(0, 6).map(work => <WorkCard key={work.id} work={work} />)}</div>
      {works.length > 6 && <a className="button primary all-link" href="#/all">すべての作品を見る</a>}
    </section>}
  </>
}
