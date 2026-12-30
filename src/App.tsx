import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Brand, useMotion } from './components/Studio'
import { media, sections, visibleSections, works } from './data/catalog'
import { About } from './pages/About'
import { CategoryPage, MissingPage } from './pages/CategoryPage'
import { Home, AllWorks } from './pages/Home'
import { WorkPage } from './pages/WorkPage'

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

function getRoute() {
  return window.location.hash
}

function decode(segment: string) {
  try { return decodeURIComponent(segment) } catch { return segment }
}

export default function App() {
  const motion = useMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const header = useRef<HTMLElement>(null)
  useEffect(() => {
    const sync = () => header.current?.classList.toggle('scrolled', scrollY > 16)
    sync()
    window.addEventListener('scroll', sync, { passive: true })
    return () => window.removeEventListener('scroll', sync)
  }, [])
  useEffect(() => {
    const dismiss = () => header.current?.querySelector("details")?.removeAttribute("open")
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) {dismiss(); setMenuOpen(false)}
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [menuOpen])
  const route = useSyncExternalStore(subscribe, getRoute)
  const parts = route.replace(/^#\/?/, '').split('/').map(decode)
  const [page, id] = parts
  const isHome = !page || page === 'home'
  const work = id ? works.find((item) => item.category === page && item.id === id) : undefined
  const main = useRef<HTMLElement>(null)
  const origin = useRef<{ href: string; y: number } | null>(null)
  const previousRoute = useRef(route)
  const navigation = [
    { id: 'home', name: 'ホーム', href: '#/' },
    ...visibleSections.map((section) => ({ ...section, href: '#/' + section.id })),
  ]

  const portfolio = navigation.filter(n=>!['home','about','skills','works'].includes(n.id))
  const navLink = (item:typeof navigation[number]) => <a key={item.id} href={item.href}
    aria-current={(isHome ? 'home' : page) === item.id ? 'location' : undefined}>{item.name}</a>
  useLayoutEffect(() => {
    const remember = (event: MouseEvent) => {
      if (work || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      const link = event.target instanceof Element && event.target.closest('.work-card a')
      if (link) {
        origin.current = { href: location.hash || '#/', y: scrollY }
        history.replaceState({ listY: scrollY }, '')
      }
    }
    document.addEventListener('click', remember, true)
    return () => document.removeEventListener('click', remember, true)
  }, [work])

  useLayoutEffect(() => {
    setMenuOpen(false)
    const title = page==='works' && !work ? '受注実績' : page==='all' ? 'すべての作品' : work?.title ?? sections.find((section) => section.id === page)?.name
    document.title = title ? title + ' | Playful Studio' : 'Playful Studio'
    const description = work?.description ?? 'AIと一緒に、さまざまな創作に挑戦する場所。Playful Studioの個人ポートフォリオ。'
    const meta = (property: string, content: string) => {
      const tag = document.querySelector<HTMLMetaElement>('meta[property="' + property + '"]')
      if (tag) tag.content = content
    }
    document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = description
    meta('og:title', document.title)
    meta('og:description', description)
    meta('og:image', new URL(media(work?.cover.src ?? 'media/studio/sky.webp'), location.href).href)
    meta('og:image:alt', work?.cover.alt ?? 'Playful Studio')
    const returning = !work && origin.current?.href === route
    if (returning && origin.current) {
      window.scrollTo(0, origin.current.y)
    } else if (!work && typeof history.state?.listY === 'number') {
      window.scrollTo(0, history.state.listY)
    } else if (isHome && id === 'categories') {
      document.getElementById('categories')?.scrollIntoView()
    } else if (previousRoute.current !== route) {
      main.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
    if (!work) origin.current = null
    previousRoute.current = route
  }, [route, isHome, id, work, page])

  return <div className="studio" data-motion={motion.enabled} data-home={isHome}>
    <svg width="0" height="0" aria-hidden="true" style={{position:'absolute'}}>
      <defs>
        {/* The generated sheet has a matte up to 144/255. Keep the upper alpha ramp for soft edges. */}
        <filter id="studio-alpha" colorInterpolationFilters="sRGB">
          <feComponentTransfer><feFuncA type="linear" slope="2.5" intercept="-1.45"/></feComponentTransfer>
        </filter>
      </defs>
    </svg>
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>本文へ移動</a>
    <header ref={header} className="site-header">
      <div className="shell header-inner" data-expanded={menuOpen}
        onKeyDown={event => {
          if (event.key === 'Escape') {
            header.current?.querySelector('details')?.removeAttribute('open')
            setMenuOpen(false)
            menuButton.current?.focus()
          }
        }}>
        <Brand />
        <button ref={menuButton} className="menu-switch" aria-label="メニュー" type="button"
          aria-expanded={menuOpen} aria-controls="site-nav" onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
        <nav id="site-nav" className="site-nav" onClick={e=>{if((e.target as Element).closest("a")){setMenuOpen(false);header.current?.querySelector("details")?.removeAttribute("open")}}} aria-label="メインナビゲーション">
          {navLink(navigation[0])}
          {!!portfolio.length && <details className="work-menu"><summary className={portfolio.some(n=>n.id===page)?'current':''}>作品一覧</summary><div>{portfolio.map(navLink)}</div></details>}
          {navigation.slice(1).filter(n=>!portfolio.includes(n)).map(navLink)}
        </nav>
        {!motion.reduced && <button type="button" className="motion-switch" onClick={motion.toggle}
          aria-label={motion.enabled ? 'アニメーションを停止' : 'アニメーションを再開'}
          title={motion.enabled ? 'アニメーションを停止' : 'アニメーションを再開'}>
          <span aria-hidden="true" className={motion.enabled ? 'pause' : 'resume'} />
        </button>}
      </div>
    </header>
    <main key={isHome ? "home" : route} className="shell main" id="main-content" ref={main} tabIndex={-1}>
      {parts.length > 2 ? <MissingPage />
        : isHome && (!id || id === 'categories') ? <Home motion={motion.enabled} />
        : page === 'all' && !id ? <AllWorks />
        : page === 'about' && !id ? <About />
        : id ? (work ? <WorkPage key={work.id} work={work} returnTo={origin.current?.href} /> : <MissingPage />)
        : <CategoryPage id={page} />}
    </main>
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div><Brand /><small>© Playful Studio</small></div>
        <nav aria-label="フッター">{visibleSections.map(section =>
          <a key={section.id} href={'#/' + section.id}>{section.name}</a>)}</nav>
        <button className="back-top" type="button" onClick={() => {
          main.current?.focus({ preventScroll: true })
          window.scrollTo({ top: 0, behavior: motion.enabled ? 'smooth' : 'instant' })
        }}>トップへ戻る <span aria-hidden="true">↑</span></button>
      </div>
    </footer>
  </div>
}
