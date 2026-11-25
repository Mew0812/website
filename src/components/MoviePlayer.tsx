import { useState } from 'react'
import { media } from '../data/catalog'
import type { MovieWork } from '../types'
import { Icon } from './Icon'
import { Picture } from './WorkCard'

export function MoviePlayer({ work }: { work: MovieWork }) {
  const [showYouTube, setShowYouTube] = useState(false)
  if (work.video.kind === 'mp4') {
    return <video className="player" controls playsInline preload="none" poster={media(work.cover.src)}
      src={media(work.video.src)} aria-label={work.title} />
  }

  const id = encodeURIComponent(work.video.id)
  return <>
    {showYouTube
      ? <iframe className="player" title={work.title}
          src={'https://www.youtube-nocookie.com/embed/' + id}
          referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen />
      : <button className="youtube-preview player" type="button" onClick={() => setShowYouTube(true)}>
          <Picture image={work.cover} />
          <span><Icon name="play" /> YouTubeプレーヤーを表示</span>
        </button>}
    <a className="text-link" href={'https://www.youtube.com/watch?v=' + id}>YouTubeで見る</a>
  </>
}
