import { Icon } from '../components/Icon'
import { Hero, StudioIcon } from '../components/Studio'
import { WorkCard } from '../components/WorkCard'
import { visibleSections, works } from '../data/catalog'

function Heading({ id, title, label }: { id: string; title: string; label: string }) {
  return <div className="section-heading">
    <h2 id={id}><Icon name="spark" />{title}<Icon name="spark" /></h2>
    <p>{label}</p>
  </div>
}

export function Home({ motion }: { motion: boolean }) {
  return <>
    <Hero motion={motion} video={import.meta.env.VITE_HERO_VIDEO} />
    <section className="home-section" id="categories" aria-labelledby="category-title">
      <Heading id="category-title" title={works.length ? "Categories" : "About"} label={works.length ? "カテゴリー" : "プロフィール"} />
      <div className="category-grid">
        {visibleSections.map(section => <a key={section.id} href={'#/' + section.id}
          className="category-card" data-theme={section.id}>
          <StudioIcon id={section.id} />
          <div>
            <span className="category-title">{works.length ? section.name : "Playful Studio"}</span>
            <span className="category-label">{works.length ? section.label : "プロフィールを見る"}</span>

          </div>
          <span className="category-chevron"><Icon name="chevron" /></span>
        </a>)}
      </div>
    </section>
    {works.length > 0 && <section className="home-section" id="latest" aria-labelledby="latest-title">
      <Heading id="latest-title" title="Latest Works" label="新着作品" />
      {works.every(work => work.sample) && <p className="section-note">表示中の作品はサンプルです</p>}
      <div className="work-grid">{works.slice(0, 6).map(work => <WorkCard key={work.id} work={work} />)}</div>
    </section>}
  </>
}
