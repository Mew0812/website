import { useRef, useState } from 'react'
import { media } from '../data/catalog'
import type { WorkVideo } from '../types'
import { Icon } from './Icon'

type Props = { title: string; video: Extract<WorkVideo, { kind: 'mp4' }>; poster: string }

export function IntroPlayer({ title, video, poster }: Props) {
  const ref = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'active' | 'ended' | 'failed'>('idle')
  const [expanded, setExpanded] = useState(false)
  function expand() {
    const el = ref.current as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
    if (expanded) return setExpanded(false)
    try {
      if (document.fullscreenEnabled && el.requestFullscreen) {
        el.requestFullscreen().catch(() => setExpanded(true))
      } else if (el.webkitEnterFullscreen) el.webkitEnterFullscreen()
      else setExpanded(true)
    } catch { setExpanded(true) }
  }
  const active = state === 'active'
  const label = state === 'failed' ? '再試行' : state === 'ended' ? 'もう一度再生' : '再生'

  function start() {
    const player = ref.current!
    setState('loading')
    // Keep play() in the original tap handler for iOS.
    if (state !== 'ended') player.src = media(video.src)
    else player.currentTime = 0
    player.play().catch(() => setState('failed'))
  }

  return <div className="player intro-player" data-expanded={expanded} data-portrait={video.portrait}>
    <video ref={ref} aria-label={title} controls={active} playsInline preload="none"
      onPlaying={() => setState('active')} onEnded={() => { setExpanded(false); setState('ended') }}
      onError={() => { setExpanded(false); setState('failed') }} />
    {active && !video.portrait && <button type="button" className="expand-video" onClick={expand}>
      {expanded ? '元に戻す' : '全画面'}
    </button>}
    {!active && <button type="button" className="intro-start" onClick={start}
      aria-label={title + 'を' + label} disabled={state === 'loading'}>
      <img src={media(poster)} alt={title + 'のプレビュー'} loading="lazy" />
      <span className="play-disc"><Icon name="play" /></span>
      {state !== 'idle' && <span className="play-status" role="status">
        {state === 'loading' ? '読み込み中…' : state === 'failed' ? '読み込み失敗・再試行' : label}
      </span>}
    </button>}
  </div>
}
