import { useRef, useState, type TouchEvent } from 'react'
import type { WorkImage } from '../types'
import { Icon } from './Icon'
import { Picture } from './WorkCard'

export function ImageViewer({ images, thumbnails, compact }: { images: WorkImage[]; thumbnails?: boolean; compact?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const suppress = useRef(0)
  const image = images[index]
  const [actual, setActual] = useState(false)
  const wide = !compact && images.length > 1 && image.width > image.height
  const multiple = images.length > 1

  function step(delta: number) {
    setActual(false)
    setIndex(current => (current + delta + images.length) % images.length)
  }

  function begin(event: TouchEvent) {
    const touch = event.touches[0]
    suppress.current = 0
    start.current = event.touches.length === 1 && touch.clientX > 18 && touch.clientX < window.innerWidth - 18 ? { x: touch.clientX, y: touch.clientY } : null
  }

  function finish(event: TouchEvent) {
    if (!start.current || !multiple) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - start.current.x
    const dy = touch.clientY - start.current.y
    start.current = null
    if (Math.max(Math.abs(dx),Math.abs(dy)) > 12) suppress.current = Date.now()+450
    if (Math.abs(dx) > Math.max(40, Math.abs(dy) * 1.4)) step(dx < 0 ? 1 : -1)
  }

  const controls = multiple && <div className="gallery-controls">
    <button type="button" aria-label="前の画像" onClick={() => step(-1)}><Icon name="chevron" /></button>
    <span aria-live="polite">{index + 1} / {images.length}</span>
    <button type="button" aria-label="次の画像" onClick={() => step(1)}><Icon name="chevron" /></button>
  </div>

  return <div className="viewer" data-tall={thumbnails && image.height>image.width} data-icon={image.presentation === 'icon'}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft') step(-1)
      if (event.key === 'ArrowRight') step(1)
    }}>
    <button className="zoom-image" type="button"
      onPointerDown={event => { if (event.pointerType === "mouse") suppress.current = 0 }}
      onClick={event => { if (!event.detail || Date.now() >= suppress.current) dialog.current?.showModal() }}
      onTouchCancel={()=>{start.current=null}} onTouchStart={begin} onTouchEnd={finish} aria-label={image.alt + 'を拡大'}>
      <Picture key={index} image={image} />
      <span>画像を拡大</span>
    </button>
    {!compact && multiple && <p className="shot-caption">{thumbnails ? image.alt.replace(/^[^｜]+｜/, "") : image.alt}</p>}
    {controls}
    {thumbnails && multiple && <div className="shot-strip">{images.map((item,i) =>
      <button key={item.src} type="button" aria-current={i === index} onClick={() => step(i-index)}>
        <Picture image={item}/>
      </button>)}</div>}
    <dialog ref={dialog} className="lightbox" onClose={() => setActual(false)} aria-label="拡大画像"
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
      <button className="lightbox-close" type="button" aria-label="閉じる"
        onClick={() => dialog.current?.close()}><Icon name="close" /></button>
      {wide && <button className="size-toggle" type="button" aria-pressed={actual}
        onClick={() => setActual(!actual)}>{actual ? '全体を表示' : '原寸で表示'}</button>}
      <div key={index} className={actual ? 'actual-size' : undefined}
        onTouchStart={actual ? undefined : begin} onTouchEnd={actual ? undefined : finish}><Picture image={image} /></div>
      {controls}
    </dialog>
  </div>
}
