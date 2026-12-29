import { useEffect, useRef, useState } from 'react'
import { media, visibleSections } from '../data/catalog'
import { Icon } from './Icon'

export function Brand() {
  return <a className="brand" href="#/">
    <span className="flower" aria-hidden="true"><i /><i /><i /><i /></span>
    Playful Studio
  </a>
}

export function useMotion() {
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const toggle = () => setPaused(value => !value)
  return { enabled: !paused && !reduced, reduced, toggle }
}

export function StudioIcon({ id }: { id: string }) {
  return <img className="studio-icon" src={media('media/studio/' + id + '.webp')}
    width="280" height="280" loading="lazy" alt="" />
}

type Connection = EventTarget & { saveData?: boolean; effectiveType?: string }

function SkyVideo({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const element = video.current!
    const connection = (navigator as Navigator & { connection?: Connection }).connection
    const compact = matchMedia('(max-width: 800px)')
    let visible = false
    const sync = () => {
      if (connection?.saveData || connection?.effectiveType?.includes('2g') || compact.matches || document.hidden || !visible) {
        element.pause()
        element.classList.remove('playing')
        return
      }
      if (!element.hasAttribute('src')) element.src = media(src)
      element.play().catch(() => element.classList.remove('playing'))
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer.observe(element)
    compact.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    connection?.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      compact.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      connection?.removeEventListener('change', sync)
      element.pause()
    }
  }, [src])
  return <video ref={video} muted loop playsInline preload="none"
    onPlaying={event => event.currentTarget.classList.add('playing')}
    onError={event => event.currentTarget.classList.remove('playing')} />
}

export function Hero({ motion, video }: { motion: boolean; video?: string }) {
  const hero = useRef<HTMLElement>(null)
  useEffect(() => {
    const element = hero.current!
    const desktop = matchMedia('(min-width: 801px)')
    if (!motion) return
    let frame = 0
    let visible = true
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      element.classList.toggle('offscreen', !visible)
      if (visible) schedule()
    })
    const point = (event?: PointerEvent) => {
      if (event && (event.pointerType !== 'mouse' || !desktop.matches)) return
      const x = event ? event.clientX / innerWidth - .5 : 0
      const y = event ? event.clientY / innerHeight - .5 : 0
      element.style.setProperty('--pan-x', x * 10 + 'px')
      element.style.setProperty('--pan-y', y * 7 + 'px')
    }
    const reset = () => point()
    const update = () => {
      frame = 0
      const offset = desktop.matches ? Math.min(scrollY * .09, 54) : 0
      element.style.setProperty('--shift', offset + 'px')
    }
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(update)
    }
    observer.observe(element)
    element.addEventListener('pointermove', point)
    element.addEventListener('pointerleave', reset)
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    desktop.addEventListener('change', schedule)
    return () => {
      observer.disconnect()
      element.classList.remove('offscreen')
      element.removeEventListener('pointermove', point)
      element.removeEventListener('pointerleave', reset)
      reset()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      desktop.removeEventListener('change', schedule)
      element.style.removeProperty('--shift')
    }
  }, [motion])
  return <section className="hero" ref={hero} aria-labelledby="home-title">
    <div className="hero-art" aria-hidden="true">
      <picture>
        <source media="(max-width: 800px)" srcSet={media('media/studio/sky-mobile.webp')} />
        <img src={media('media/studio/sky.webp')} width="1983" height="793" alt="" fetchPriority="high" />
      </picture>
      {motion && video && <SkyVideo src={video} />}
      <Icon name="spark" /><Icon name="spark" /><Icon name="spark" />
    </div>
    <div className="shell hero-copy">
      <p className="eyebrow"><Icon name="spark" /> AIとつくる作品集</p>
      <h1 id="home-title"><span>つくって、遊んで、</span><span>試して、<em>形にする。</em></span></h1>
      <p className="hero-intro">AIと一緒に、さまざまな創作に挑戦する場所。</p>
      <a className="button primary" href={visibleSections.length > 1 ? "#/home/categories" : "#/about"}>{visibleSections.length > 1 ? "カテゴリーを見る" : "プロフィールを見る"} <Icon name="chevron" /></a>
    </div>
  </section>
}
