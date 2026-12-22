import { useState } from 'react'
import { media } from '../data/catalog'
import type { WorkImage, WorkVideo } from '../types'
import { Icon } from './Icon'
import { Picture } from './WorkCard'

interface MoviePlayerProps {
  title: string
  cover: WorkImage
  video: WorkVideo
}

export function MoviePlayer({ title, cover, video }: MoviePlayerProps) {
  const [showYouTube, setShowYouTube] = useState(false)
  if (video.kind === 'mp4') {
    return <video className="player" controls playsInline preload="none" data-portrait={video.portrait} poster={media(video.poster ?? cover.src)}
      src={media(video.src)} aria-label={title} />
  }

  const id = encodeURIComponent(video.id)
  return <>
    {showYouTube
      ? <iframe className="player" title={title}
          src={'https://www.youtube-nocookie.com/embed/' + id}
          referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen />
      : <button className="youtube-preview player" type="button" onClick={() => setShowYouTube(true)}>
          <Picture image={cover} />
          <span><Icon name="play" /> YouTubeプレーヤーを表示</span>
        </button>}
    <a className="text-link" href={'https://www.youtube.com/watch?v=' + id}>YouTubeで見る</a>
  </>
}
