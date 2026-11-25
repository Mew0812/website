import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Icon } from './components/Icon'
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

function Brand() {
  return <a className="brand" href="#/"><span className="brand-mark"><Icon name="spark" /></span>Playful Studio</a>
}

export default function App() {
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

  return <>
    <a className="skip-link" href="#main-content" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>本文へ移動</a>
    <header className="site-header">
      <div className="shell header-inner"><Brand />
        <nav className="site-nav" aria-label="メインナビゲーション">
          {navigation.map((item) => <a key={item.id} href={item.href}
            aria-current={(isHome ? 'home' : page) === item.id ? 'location' : undefined}>{item.name}</a>)}
        </nav>
      </div>
    </header>
    <main className="shell main" id="main-content" ref={main} tabIndex={-1}>
      {parts.length > 2 ? <MissingPage />
        : isHome && (!id || id === 'categories') ? <Home />
        : page === 'about' && !id ? <About />
        : id ? (work ? <WorkPage key={work.id} work={work} /> : <MissingPage />)
        : <CategoryPage id={page} />}
    </main>
    <footer className="site-footer">
      <div className="shell footer-inner"><Brand /><small>© Playful Studio</small></div>
    </footer>
  </>
}
