import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Brand, useMotion } from './components/Studio'
import { sections, visibleSections, works } from './data/catalog'
import { About } from './pages/About'
import { CategoryPage, MissingPage } from './pages/CategoryPage'
import { Home } from './pages/Home'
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
    if (!menuOpen) return
    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenuOpen(false)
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
  const previousRoute = useRef(route)
  const navigation = [
    { id: 'home', name: 'Home', href: '#/' },
    ...visibleSections.map((section) => ({ ...section, href: '#/' + section.id })),
  ]

  useEffect(() => {
    setMenuOpen(false)
    const title = work?.title ?? sections.find((section) => section.id === page)?.name
    document.title = title ? title + ' | Playful Studio' : 'Playful Studio'
    if (isHome && id === 'categories') {
      document.getElementById('categories')?.scrollIntoView()
    } else if (previousRoute.current !== route) {
      main.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
    previousRoute.current = route
  }, [route, isHome, id, work, page])

  return <div className="studio" data-motion={motion.enabled} data-home={isHome}>
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>本文へ移動</a>
    <header ref={header} className="site-header">
      <div className="shell header-inner" data-expanded={menuOpen}
        onKeyDown={event => {
          if (event.key === 'Escape' && menuOpen) {
            setMenuOpen(false)
            menuButton.current?.focus()
          }
        }}>
        <Brand />
        <button ref={menuButton} className="menu-switch" aria-label="メニュー" type="button"
          aria-expanded={menuOpen} aria-controls="site-nav" onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
        <nav id="site-nav" className="site-nav" onClick={() => setMenuOpen(false)} aria-label="メインナビゲーション">
          {navigation.map((item) => <a key={item.id} href={item.href}
            aria-current={(isHome ? 'home' : page) === item.id ? 'location' : undefined}>{item.name}</a>)}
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
        : page === 'about' && !id ? <About />
        : id ? (work ? <WorkPage key={work.id} work={work} /> : <MissingPage />)
        : <CategoryPage id={page} />}
    </main>
    <footer className="site-footer">
      <div className="shell footer-inner"><Brand /><small>© Playful Studio</small></div>
    </footer>
  </div>
}
