import { Icon } from '../components/Icon'
import { WorkCard } from '../components/WorkCard'
import { sections, works } from '../data/catalog'

export function CategoryPage({ id }: { id: string }) {
  const section = sections.find((item) => item.id === id)
  if (!section) return <MissingPage />
  const items = works.filter((work) => work.category === id)
  return <>
    <div className="page-banner" data-theme={section.id}>
      <span className="category-icon"><Icon name={section.icon} /></span>
      <div><p className="eyebrow">{section.label}</p><h1>{section.name}</h1><p>{section.description}</p></div>
    </div>
    {items.length
      ? <div className={section.layout === 'masonry' ? 'masonry' : 'work-grid'} data-theme={section.id}>
          {items.map((work) => <WorkCard key={work.id} work={work} />)}
        </div>
      : <div className="empty"><p>公開中の作品はありません。</p><a className="button primary" href="#/">ホームへ戻る</a></div>}
  </>
}

export function MissingPage() {
  return <div className="empty"><h1>ページが見つかりません</h1>
    <a className="button primary" href="#/">ホームへ戻る</a></div>
}
