import { Stories } from './Stories'
import { StudioIcon } from '../components/Studio'
import { WorkCard } from '../components/WorkCard'
import { sections, works, stories } from '../data/catalog'

export function CategoryPage({ id }: { id: string }) {
  const section = sections.find((item) => item.id === id)
  if (!section) return <MissingPage />
  const cards = stories.filter(s=>s.page===id)
  const items = works.filter((work) => work.category === id)
  if(id==='works')return <section className="orders" data-theme="works">
    <header><StudioIcon id="works"/><h1>受注実績</h1></header>
    <div id="jobs"/>
    {!!cards.length && <Stories items={cards}/>}
    <a className="button primary" href="#/">ホームへ戻る</a>
  </section>
  if(id==='games'&&!items.length)return <section className="game-soon page-banner" data-theme={id}>
    <div className="float-game"><StudioIcon id={section.id}/><span aria-hidden="true">✦</span><span aria-hidden="true">✧</span></div>
    <h1>{section.name}</h1><h2>ただいま制作中です</h2>
    <p>遊び心のあるゲームを制作しています。<br/>公開までもう少しお待ちください。</p>
    <a className="button primary" href="#/">ホームへ戻る</a>
  </section>
  return <>
    <div className="page-banner" data-theme={section.id}>
      <StudioIcon id={section.id} />
      <div><h1>{section.name}</h1><p>{section.description}</p></div>
    </div>
    {!!cards.length && <Stories key={id} items={cards}/>}
    {items.length
      ? <div className={section.layout === 'masonry' ? 'masonry' : 'work-grid'} data-theme={section.id}>
          {items.map((work) => <WorkCard key={work.id} work={work} />)}
        </div>
      : !cards.length && <div className="empty"><p>準備中です。公開中の作品はありません。</p><a className="button primary" href="#/">ホームへ戻る</a></div>}
  </>
}

export function MissingPage() {
  return <div className="empty"><h1>ページが見つかりません</h1>
    <a className="button primary" href="#/">ホームへ戻る</a></div>
}
