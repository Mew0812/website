import { useRef } from 'react'
import { media } from '../data/catalog'
import type { WorkImage } from '../types'
import { Icon } from './Icon'
import { Picture } from './WorkCard'

export function ImageViewer({ image }: { image: WorkImage }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return <>
    <button className="zoom-image" type="button" onClick={() => dialog.current?.showModal()}
      aria-label={image.alt + 'を拡大'}>
      <Picture image={image} />
      <span>画像を拡大</span>
    </button>
    <dialog ref={dialog} className="lightbox" aria-label="拡大画像"
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close() }}>
      <button className="lightbox-close" type="button" aria-label="閉じる"
        onClick={() => dialog.current?.close()}><Icon name="close" /></button>
      <img src={media(image.src)} alt={image.alt} loading="lazy" />
    </dialog>
  </>
}
