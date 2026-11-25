import { ImageViewer } from '../components/ImageViewer'
import { MoviePlayer } from '../components/MoviePlayer'
import { sections } from '../data/catalog'
import type { Work } from '../types'

export function WorkPage({ work }: { work: Work }) {
  const category = sections.find((section) => section.id === work.category)
  const purpose = work.category === 'art' ? undefined : work.purpose

  return <article className="detail" data-theme={work.category}>
    <nav aria-label="パンくずリスト" className="breadcrumbs"><a href="#/">Home</a>
      <span aria-hidden="true">/</span><a href={'#/' + work.category}>{category?.name}</a></nav>
    <header className="detail-heading">
      <div className="work-meta"><span className="tag">{category?.name}</span>
        {work.sample && <span className="sample">サンプル</span>}
        <time dateTime={work.date}>{work.date.replaceAll('-', '.')}</time>
        {work.category === 'movies' && <span>{work.duration}</span>}
      </div>
      <h1>{work.title}</h1>
      <p>{work.description}</p>
      {work.category === 'apps' && work.url && <a href={work.url} className="button primary">アプリを開く</a>}
    </header>
    {work.category === 'movies' ? <MoviePlayer work={work} /> : <ImageViewer image={work.cover} />}
    {work.category === 'apps' && !!work.screenshots?.length && <section className="detail-section">
      <h2>スクリーンショット</h2><div className="screenshots">
        {work.screenshots.map((image) => <ImageViewer key={image.src} image={image} />)}
      </div>
    </section>}
    {purpose && <section className="detail-section"><h2>制作目的</h2><p>{purpose}</p></section>}
    {work.category === 'apps' && !!work.features?.length && <section className="detail-section">
      <h2>主な機能</h2><ul>{work.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
    </section>}
    {!!work.tools?.length && <section className="detail-section">
      <h2>{work.category === 'apps' ? '使用技術・AI' : work.category === 'art' ? '使用したAI' : '使用ソフト・AI'}</h2>
      <ul className="pills">{work.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>
    </section>}
    {work.category === 'art' && work.prompt && <section className="detail-section">
      <h2>使用したプロンプト</h2><p className="prompt">{work.prompt}</p>
    </section>}
  </article>
}
