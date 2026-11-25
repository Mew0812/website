import { media, sections } from '../data/catalog'
import type { Work, WorkImage } from '../types'
import { Icon } from './Icon'

export function Picture({ image }: { image: WorkImage }) {
  return <img src={media(image.src)} alt={image.alt} width={image.width}
    height={image.height} loading="lazy" decoding="async" />
}

export function WorkCard({ work }: { work: Work }) {
  const category = sections.find((section) => section.id === work.category)
  return <article className="work-card" data-theme={work.category}>
    <a href={'#/' + work.category + '/' + encodeURIComponent(work.id)}>
      <div className="work-cover">
        <Picture image={work.cover} />
        {work.category === 'movies' && <>
          <span className="card-play"><Icon name="play" /></span>
          <span className="duration">{work.duration}</span>
        </>}
      </div>
      <div className="work-copy">
        <div className="work-meta">
          <span className="tag">{category?.name}</span>
          {work.sample && <span className="sample">サンプル</span>}
          <time dateTime={work.date}>{work.date.replaceAll('-', '.')}</time>
        </div>
        <h3>{work.title}</h3>
        <p>{work.description}</p>
      </div>
    </a>
  </article>
}
