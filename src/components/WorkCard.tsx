import { useState } from 'react'
import { media, sections } from '../data/catalog'
import type { Work, WorkImage } from '../types'
import { StudioIcon } from './Studio'
import { Icon } from './Icon'

export function Picture({ image }: { image: WorkImage }) {
  return <img src={media(image.src)} srcSet={image.src2x ? media(image.src2x) + " 2x" : undefined} alt={image.alt} width={image.width}
    height={image.height} loading="lazy" decoding="async" />
}

export function WorkCard({ work }: { work: Work }) {
  const [failed, setFailed] = useState(false)
  const { cover } = work
  const fallback = failed || !cover.src || (!cover.src2x && Math.min(cover.width, cover.height) < 160)
  const fit = cover.fit ?? (['apps', 'software', 'works'].includes(work.category) ? 'contain' : 'cover')
  const limitSize = !cover.src2x && !cover.presentation
  const category = sections.find((section) => section.id === work.category)
  return <article className="work-card" data-theme={work.category}>
    <a href={'#/' + work.category + '/' + encodeURIComponent(work.id)}>
      <div className="work-cover" data-fit={fit} data-icon={fallback || cover.presentation === 'icon'}>
        {fallback ? <StudioIcon id={work.category} /> :
          <img src={media(cover.src)} alt={cover.alt} width={cover.width} height={cover.height}
            loading="lazy" decoding="async" onError={() => setFailed(true)}
            srcSet={cover.src2x ? media(cover.src2x) + ' 2x' : undefined}
            style={{
              objectPosition: cover.position,
              maxWidth: limitSize ? cover.width : undefined,
              maxHeight: limitSize ? cover.height : undefined,
            }} />}
        {work.category === 'movies' && <>
          <span className="card-play"><Icon name="play" /></span>
          <span className="duration">{work.duration}</span>
        </>}
      </div>
      <div className="work-copy">
        <div className="work-meta">
          <span className="tag">{category?.name}</span>
          {work.sample && <span className="sample">サンプル</span>}
          {work.category === 'software' && work.status && <span>{work.status}</span>}
          <time dateTime={work.date}>{work.date.replaceAll('-', '.')}</time>
        </div>
        <h3>{work.title}</h3>
        <p>{work.summary ?? work.description}</p>
      </div>
    </a>
  </article>
}
