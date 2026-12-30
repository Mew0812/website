import { displayDate } from '../date'
import { FeatureIcon } from '../components/Icon'
import { ImageViewer } from '../components/ImageViewer'
import { MoviePlayer } from '../components/MoviePlayer'
import { CardHero } from '../components/WorkCard'
import { sections } from '../data/catalog'
import type { Work, IconName } from '../types'


function Notes({ text }: { text: string }) {
  return <div className="software-notes">{text.split('\n').map(line => {
    const [label, body] = line.split('｜')
    return <div key={line}>{body && <strong>{label}</strong>}<p>{body ?? label}</p></div>
  })}</div>
}

// Legacy single-sentence entries keep their original editable body.
const labels: Record<string, [string, IconName][]> = {
  todo: [['タスク管理','clipboard'],['チェックリスト','checklist'],['分類と並び替え','folder'],['重要・完了タスク','star']],
  habit: [['習慣の登録','calendar'],['実施の記録','checklist'],['達成状況','chart'],['一覧の整理','folder']],
  diet: [['栄養の集計','chart'],['セット入力','folder'],['目標の切り替え','branch'],['食事の振り返り','chart']],
  fitness: [['種目の選択','folder'],['セットの記録','edit'],['履歴の編集','calendar'],['トレーニング量','chart'],['バックアップ','shield']],
}

const icons:Record<string,IconName[]> = {
  'block-studio':['globe','games','clock','calendar','unlock','shield','chart'],
  'video-studio':['folder','search','star','play','controls','phone','broadcast'],
  'model-studio':['art','checklist','calculator','cube','folder','clock'],
}

function Features({work}: {work: Work}) {
  return <ul className="software-features">{work.features?.map((feature, index) => {
    const [first, body, more] = feature.split('｜')
    const [label, icon] = labels[work.id]?.[index] ?? ['', 'spark']
    const name = body ? first : label || first
    const detail = body || (label ? first : '')
    return <li key={index} data-legacy={body ? undefined : label ? 'body' : 'title'}>
      <span className="feature-number" aria-hidden="true"><FeatureIcon name={icons[work.id]?.[index] ?? work.featureIcons?.[index] ?? icon}/></span>
      {more ? <details><summary><strong>{name}</strong><span>{detail}</span></summary><p>{more}</p></details>
        : <><strong>{name}</strong><div>{detail}</div></>}
    </li>
  })}</ul>
}

function Timeline({ items }: { items: NonNullable<Work['history']> }) {
  const rows = [...items].sort((a,b) => b.date.localeCompare(a.date)).map(({date,text},i) => {
    const version = text.match(/^\d+\.\d+\.\d+\s+/)?.[0]
    return <div key={date+text} className="release">
      {version && <strong>v{version.trim()}</strong>} <time dateTime={date}>{displayDate(date)}</time> {!i && <span className="tag">最新版</span>}
      <p>{text.slice(version?.length ?? 0)}</p>
    </div>
  })
  return <>{rows.slice(0,3)}{rows.length>3 && <details><summary>すべての更新履歴を見る</summary>{rows.slice(3)}</details>}</>
}

export function WorkPage({ work, returnTo }: { work: Work; returnTo?: string }) {
  const category = sections.find((section) => section.id === work.category)

  const back = returnTo ?? '#/' + work.category

  const desktop = work.category === 'software'
  const video = (work.introVideo && <section className="detail-section">
      <h2>紹介動画</h2>
      <MoviePlayer intro title={work.title + 'の紹介動画'} cover={work.cover} video={work.introVideo} />
    </section>)
  const mobile = work.category==='apps' && !work.introVideo
  const purpose = (work.purpose && <section className="detail-section"><h2>{mobile?'開発のきっかけ':'制作目的'}</h2>{desktop ? <Notes text={work.purpose}/> : <p>{work.purpose}</p>}</section>)
  return <article className="detail" data-accent={('theme' in work ? work.theme : undefined) ?? ({habit:'mint', diet:'pink', todo:'lavender'} as Record<string,string>)[work.id] ?? (desktop ? 'lavender' : 'blue')} data-theme={work.category}>
    <nav aria-label="パンくずリスト" className="breadcrumbs"><a className="back-list" href={back}>一覧に戻る</a><a href="#/">ホーム</a>
      <span aria-hidden="true">/</span><a href={'#/' + work.category}>{category?.name}</a></nav>
    <div className="work-intro">
      <header className="detail-heading">
        <div className="work-meta"><span className="tag">{category?.name}</span>
          {work.sample && <span className="sample">サンプル</span>}
          <time dateTime={work.date} aria-label={'制作日 ' + displayDate(work.date)}>{displayDate(work.date)}</time>
          {work.updatedAt && <span>最終更新日 <time dateTime={work.updatedAt}>{displayDate(work.updatedAt)}</time></span>}
          {work.category === 'movies' && <span>{work.duration}</span>}
        </div>
        <h1>{work.title}</h1>
        {work.tagline && <strong className="tagline">{work.tagline}</strong>}
        <div className="work-meta">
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
        : work.card ? <CardHero work={work} /> : <ImageViewer images={[work.cover]} />}
    </div>
    {desktop ? video : !mobile && purpose}
    {!!work.features?.length && <section className="detail-section">
      <h2>{work.category==='games'?'ゲームの特徴':'主な機能'}</h2><Features work={work}/>
    </section>}

    {!!work.screenshots?.length && <section className="detail-section">
      <h2>スクリーンショット</h2><div className="screenshots" data-portrait={work.screenshots[0].height > work.screenshots[0].width}>
        <ImageViewer thumbnails={desktop} images={work.screenshots} />
      </div>
    </section>}
    {work.category==='games' && work.instructions && <section className="detail-section"><h2>遊び方</h2><p>{work.instructions}</p></section>}
    {desktop||mobile ? purpose : video}
    {work.highlights && <section className="detail-section"><h2>工夫した点</h2>{desktop ? <Notes text={work.highlights}/> : <p>{work.highlights}</p>}</section>}
    {work.category === 'art' && work.prompt && <section className="detail-section">
      <h2>使用したプロンプト</h2><p className="prompt">{work.prompt}</p>
    </section>}
    {!!work.history?.length && <section className="detail-section"><h2>更新履歴</h2>
      <Timeline items={work.history}/>
    </section>}
  </article>
}
