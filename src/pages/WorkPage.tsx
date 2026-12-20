import { ImageViewer } from '../components/ImageViewer'
import { MoviePlayer } from '../components/MoviePlayer'
import { WorkCard } from '../components/WorkCard'
import { sections, works } from '../data/catalog'
import type { Work } from '../types'

const toolLabels: Record<Work['category'], string> = {
  apps: '使用技術・AI',
  art: '使用したAI',
  movies: '使用ソフト・AI',
  software: '使用したAI・開発ツール',
  works: '使用したAI・開発ツール',
}

export function WorkPage({ work, returnTo }: { work: Work; returnTo?: string }) {
  const category = sections.find((section) => section.id === work.category)

  const peers = works.filter(item => item.category === work.category)
  const index = peers.indexOf(work)
  const previous = peers[index - 1]
  const next = peers[index + 1]
  const related = peers.filter(item => item !== work).slice(0, 3)
  const link = (item: Work) => '#/' + item.category + '/' + encodeURIComponent(item.id)
  const back = returnTo ?? '#/' + work.category

  return <article className="detail" data-theme={work.category}>
    <nav aria-label="パンくずリスト" className="breadcrumbs"><a className="back-list" href={back}>一覧に戻る</a><a href="#/">Home</a>
      <span aria-hidden="true">/</span><a href={'#/' + work.category}>{category?.name}</a></nav>
    <div className="work-intro">
      <header className="detail-heading">
        <div className="work-meta"><span className="tag">{category?.name}</span>
          {work.sample && <span className="sample">サンプル</span>}
          <time dateTime={work.date} aria-label={'制作日 ' + work.date}>{work.date.replaceAll('-', '.')}</time>
          {work.updatedAt && <span>最終更新日 <time dateTime={work.updatedAt}>{work.updatedAt.replaceAll('-', '.')}</time></span>}
          {work.category === 'movies' && <span>{work.duration}</span>}
        </div>
        <h1>{work.title}</h1>
        <p>{work.description}</p>
        {work.url && <a href={work.url} className="button primary">{work.category === 'apps' ? 'アプリを開く' : '公開ページを開く'}</a>}
      </header>
      {work.category === 'movies'
        ? <MoviePlayer title={work.title} cover={work.cover} video={work.video} />
        : <ImageViewer images={[work.cover]} />}
    </div>
    {!!work.screenshots?.length && <section className="detail-section">
      <h2>スクリーンショット</h2><div className="screenshots">
        <ImageViewer images={work.screenshots} />
      </div>
    </section>}
    {work.purpose && <section className="detail-section"><h2>制作目的</h2><p>{work.purpose}</p></section>}
    {!!work.features?.length && <section className="detail-section">
      <h2>主な機能</h2><ul>{work.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
    </section>}
    {work.highlights && <section className="detail-section"><h2>工夫した点</h2><p>{work.highlights}</p></section>}
    {!!work.tools?.length && <section className="detail-section">
      <h2>{toolLabels[work.category]}</h2>
      <ul className="pills">{work.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
    </section>}
    {work.category === 'art' && work.prompt && <section className="detail-section">
      <h2>使用したプロンプト</h2><p className="prompt">{work.prompt}</p>
    </section>}
    {work.introVideo && <section className="detail-section">
      <h2>紹介動画</h2>
      <MoviePlayer title={work.title + 'の紹介動画'} cover={work.cover} video={work.introVideo} />
    </section>}
    {peers.length > 1 && <nav className="work-neighbors" aria-label="同じカテゴリーの作品">
      {previous && <a href={link(previous)}>前の作品<strong>{previous.title}</strong></a>}
      {next && <a href={link(next)}>次の作品<strong>{next.title}</strong></a>}
    </nav>}
    {related.length > 0 && <section className="detail-section">
      <h2>関連作品</h2>
      <div className="work-grid">{related.map(item => <WorkCard key={item.id} work={item} />)}</div>
    </section>}
  </article>
}
