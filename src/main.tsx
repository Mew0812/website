import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './style.css'
import './sections.css'
import './cards.css'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

import { ImageViewer } from './components/ImageViewer'
import type { WorkImage } from './types'

// Independent roots for cards inserted by the local editor.
if (import.meta.env.VITE_INLINE_EDITOR) {
  customElements.define('job-gallery', class extends HTMLElement {
    images: WorkImage[] = []
    private root?: ReturnType<typeof createRoot>
    connectedCallback() {
      this.root = createRoot(this)
      this.root.render(<ImageViewer compact images={this.images}/>)
    }
    disconnectedCallback() {
      const root = this.root
      queueMicrotask(() => root?.unmount())
    }
  })
}
