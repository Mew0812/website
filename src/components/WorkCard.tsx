import { useRef, useState, type CSSProperties } from 'react'
import { media } from '../data/catalog'
import type { Work, WorkImage } from '../types'
import { StudioIcon } from './Studio'

export function Picture({ image }: { image: WorkImage }) {
  return <img src={media(image.src)} srcSet={image.src2x ? media(image.src2x) + " 2x" : undefined} alt={image.alt} width={image.width}
    height={image.height} loading="lazy" decoding="async" />
}

function CardLayers({work}: {work: Work}) {
  const card = work.card!
  const phone = work.category === 'apps'
  return (
      <div className="work-cover" aria-hidden="true">
        {(['main','panel','object'] as const).map(layer =>
          <div key={layer} data-layer={layer} className={layer==='main'&&phone?'device':undefined}>
            <img loading="lazy" decoding="async" alt="" src={media(card[layer])} draggable={false}
              srcSet={layer==='main' && card.small ? media(card.small)+' 540w, '+media(card.main)+' '+card.mainWidth+'w' : undefined}
              sizes={layer==='main' && card.small ? 'auto, (max-width:899px) 46vw, 290px' : undefined}/>
          </div>)}
      </div>
  )
}

export function CardHero({work}: {work: Work}) {
  const modal = useRef<HTMLDialogElement>(null)
  const card = work.card!
  const artwork = <div className="visual-card detail-art" data-product={work.id} data-theme={work.category}
      style={{'--from':card.start,'--to':card.end} as CSSProperties}>
    <div className="art-canvas"><CardLayers work={work}/></div>
  </div>
  return <div className="viewer card-hero">
    {artwork}
    <button type="button" className="zoom-image" aria-label={work.title+'の画像を拡大'} onClick={()=>modal.current?.showModal()}><span>画像を拡大</span></button>
    <dialog ref={modal} className="lightbox art-modal" aria-label="拡大画像" onClick={e=>{if(e.target===e.currentTarget)modal.current?.close()}}>
      <button type="button" className="lightbox-close" aria-label="閉じる" onClick={()=>modal.current?.close()}>×</button>
      {artwork}
    </dialog>
  </div>
}

function VisualCard({ work }: { work: Work }) {
  const card = work.card!

  return <article className="work-card visual-card" data-product={work.id} data-theme={work.category}
    style={{'--from':card.start,'--to':card.end} as CSSProperties}>
    <a href={'#/' + work.category + '/' + encodeURIComponent(work.id)}>
      <CardLayers work={work} />
      <div className="work-copy"><h3>{work.title}</h3><p>{card.copy}</p></div>
    </a>
  </article>
}

export function WorkCard({ work }: { work: Work }) {
  const [failed, setFailed] = useState(false)
  if(work.card)return <VisualCard work={work} />
  const { cover } = work
  const fallback = failed || !cover.src || (!cover.src2x && Math.min(cover.width, cover.height) < 160)
  const fit = cover.fit ?? (['apps', 'software', 'works'].includes(work.category) ? 'contain' : 'cover')
  const limitSize = !cover.src2x && !cover.presentation
  return <article className="work-card" data-sample={work.sample||undefined} data-theme={work.category}>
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
      </div>
      <div className="work-copy">
        <h3>{work.title}</h3>
        <p>{work.summary ?? work.description}</p>
      </div>
    </a>
  </article>
}
