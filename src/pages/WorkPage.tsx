import { FeatureIcon } from '../components/Icon'
import { ImageViewer } from '../components/ImageViewer'
import { MoviePlayer } from '../components/MoviePlayer'
import { WorkCard } from '../components/WorkCard'
import { sections, works } from '../data/catalog'
import type { Work } from '../types'

const toolLabels: Record<Work['category'], string> = {
  games: '開発環境',
  apps: '使用技術・AI',
  art: '使用したAI',
  movies: '使用ソフト・AI',
  software: '使用技術・開発環境',
  works: '使用したAI・開発ツール',
}

function Notes({ text }: { text: string }) {
  return <div className="software-notes">{text.split('\n').map(line => {
    const [label, body] = line.split('｜')
    return <div key={line}>{body && <strong>{label}</strong>}<p>{body ?? label}</p></div>
  })}</div>
}

function Timeline({ items }: { items: NonNullable<Work['history']> }) {
  const rows = [...items].sort((a,b) => b.date.localeCompare(a.date)).map(({date,text},i) => {
    const version = text.match(/^\d+\.\d+\.\d+\s+/)?.[0]
    return <div key={date+text} className="release">
      {version && <strong>v{version.trim()}</strong>} <time>{date}</time> {!i && <span className="tag">最新版</span>}
      <p>{text.slice(version?.length ?? 0)}</p>
    </div>
  })
  return <>{rows.slice(0,3)}{rows.length>3 && <details><summary>すべての更新履歴を見る</summary>{rows.slice(3)}</details>}</>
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

  const desktop = work.category === 'software'
  const video = (work.introVideo && <section className="detail-section">
      <h2>紹介動画</h2>
      <MoviePlayer intro title={work.title + 'の紹介動画'} cover={work.cover} video={work.introVideo} />
    </section>)
  const mobile = work.category==='apps' && !work.introVideo
  const purpose = (work.purpose && <section className="detail-section"><h2>{mobile?'開発のきっかけ':'制作目的'}</h2>{desktop ? <Notes text={work.purpose}/> : <p>{work.purpose}</p>}</section>)
  return <article className="detail" data-accent={desktop ? work.theme ?? "lavender" : undefined} data-theme={work.category}>
    <nav aria-label="パンくずリスト" className="breadcrumbs"><a className="back-list" href={back}>一覧に戻る</a><a href="#/">ホーム</a>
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
        {work.tagline && <strong className="tagline">{work.tagline}</strong>}
        <div className="work-meta">
          {work.publication === 'draft' && <span className="sample">下書き</span>}
          {work.status && <span className="tag">{work.status}</span>}
          {work.version && <span>バージョン {work.version}</span>}
          {work.devices && <span>{work.devices}</span>}
        </div>
        {work.category==='games' && work.genre && <span className="tag">{work.genre}</span>}
        <p>{work.description}</p>
        {work.status !== '公開終了' && work.access && work.access.kind !== 'showcase' && <div className="work-meta">
          {work.access.kind === 'paid' && <strong>{work.access.price}</strong>}
          {work.access.links.map(link => <a className="button primary" key={link.url} href={link.url}>{link.label}</a>)}
        </div>}
        {!work.access && work.status !== '公開終了' && work.url && <a href={work.url} className="button primary">{work.category === 'apps' ? 'アプリを開く' : '公開ページを開く'}</a>}
      </header>
      {work.category === 'movies'
        ? <MoviePlayer title={work.title} cover={work.cover} video={work.video} />
        : <ImageViewer images={[work.cover]} />}
    </div>
    {desktop ? video : !mobile && purpose}
    {!!work.features?.length && <section className="detail-section">
      <h2>{work.category==='games'?'ゲームの特徴':'主な機能'}</h2><ul className={desktop ? 'software-features' : undefined}>{work.features.map((feature, index) => {
        const [name, detail, more] = feature.split('｜')
        return <li key={feature}>{desktop && detail ? <>
          <span className="feature-number" aria-hidden="true">{work.featureIcons?.[index] ? <FeatureIcon name={work.featureIcons[index]} /> : index + 1}</span>
          {more ? <details><summary><strong>{name}</strong><span>{detail}</span></summary><p>{more}</p></details> : <><strong>{name}</strong><div>{detail}</div></>}
        </> : feature}</li>
      })}</ul>
    </section>}

    {!!work.screenshots?.length && <section className="detail-section">
      <h2>スクリーンショット</h2><div className="screenshots" data-portrait={work.screenshots[0].height > work.screenshots[0].width}>
        <ImageViewer thumbnails={desktop} images={work.screenshots} />
      </div>
    </section>}
    {work.category==='games' && work.instructions && <section className="detail-section"><h2>遊び方</h2><p>{work.instructions}</p></section>}
    {desktop||mobile ? purpose : video}
    {work.highlights && <section className="detail-section"><h2>工夫した点</h2>{desktop ? <Notes text={work.highlights}/> : <p>{work.highlights}</p>}</section>}
    {!!work.tools?.length && <section className="detail-section">
      <h2>{toolLabels[work.category]}</h2>
      {desktop ? <Notes text={work.tools.join('\n')}/> : <ul className="pills">{work.tools.map((tool) => <li key={tool}>{tool}</li>)}</ul>}
    </section>}
    {work.category === 'art' && work.prompt && <section className="detail-section">
      <h2>使用したプロンプト</h2><p className="prompt">{work.prompt}</p>
    </section>}
    {!!work.history?.length && <section className="detail-section"><h2>更新履歴</h2>
      {desktop ? <Timeline items={work.history}/> : work.history.map(item => <p key={item.date + item.text}><time dateTime={item.date}>{item.date}</time>　{item.text}</p>)}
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
