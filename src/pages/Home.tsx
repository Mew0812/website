import { Icon } from '../components/Icon'
import { WorkCard } from '../components/WorkCard'
import { media, visibleSections, works } from '../data/catalog'

export function Home() {
  return <>
    <section className="hero" aria-labelledby="home-title">
      <div className="hero-copy">
        <p className="eyebrow"><Icon name="spark" /> AI CREATIVE PORTFOLIO</p>
        <h1 id="home-title"><span>つくって、遊んで、</span><span>試して、形にする。</span></h1>
        <p className="hero-intro">AIと一緒に、さまざまな創作に挑戦する場所。</p>
        <a className="button primary" href="#/home/categories">カテゴリーを見る</a>
      </div>
      <div className="hero-art">
        <img src={media('media/studio/hero.webp')} width="1050" height="700" alt="" fetchPriority="high" />
      </div>
    </section>
    <section className="home-section" id="categories" aria-labelledby="category-title">
      <div className="section-heading">
        <div><p className="eyebrow">EXPLORE</p><h2 id="category-title">カテゴリー</h2></div>
      </div>
      <div className="category-grid">
        {visibleSections.map((section) => <a key={section.id} href={'#/' + section.id}
          className="category-card" data-theme={section.id}>
          <span className="category-icon"><Icon name={section.icon} /></span>
          <span className="category-title">{section.name}</span>
          <span className="category-label">{section.label}</span>
          <span className="category-chevron"><Icon name="chevron" /></span>
        </a>)}
      </div>
    </section>
    {works.length > 0 && <section className="home-section" id="latest" aria-labelledby="latest-title">
      <div className="section-heading">
        <div><p className="eyebrow">LATEST WORKS</p><h2 id="latest-title">新着作品</h2></div>
        {works.every((work) => work.sample) && <p className="section-note">表示中の作品はサンプルです</p>}
      </div>
      <div className="work-grid">{works.slice(0, 6).map((work) => <WorkCard key={work.id} work={work} />)}</div>
    </section>}
  </>
}
