import type { Category, IconName, Work } from '../types'
import { apps } from './apps'
import { art } from './art'
import { movies } from './movies'
import { samples } from './samples'
import { software } from './software'
import { portfolioWorks } from './works'

interface Section {
  id: Category | 'about'
  name: string
  label: string
  description: string
  icon: IconName
  layout?: 'masonry'
}

export const sections: Section[] = [
  { id: 'apps', name: 'Apps', label: 'アプリ・Webサービス', description: '日常を少し便利にするツール。', icon: 'apps' },
  { id: 'art', name: 'Art', label: 'イラスト・画像', description: '色や世界観を楽しむイラスト。', icon: 'art', layout: 'masonry' },
  { id: 'movies', name: 'Movies', label: '動画・映像作品', description: '動きと音で表現する映像。', icon: 'movies' },
  { id: 'software', name: 'Software', label: 'PC向けソフトウェア', description: 'PCで使うソフトウェア。', icon: 'software' },
  { id: 'works', name: 'Works', label: '業務効率化・自動化・その他の制作実績', description: '作業の効率化や自動化などの制作実績。', icon: 'works' },
  { id: 'about', name: 'About', label: 'プロフィール', description: 'Playful Studioについて。', icon: 'about' },
]

declare const __PORTFOLIO__: Work[]

export const works: Work[] = [
  ...__PORTFOLIO__, ...apps, ...art, ...movies, ...software, ...portfolioWorks,
  ...(import.meta.env.VITE_INCLUDE_SAMPLES === 'true' ? samples : []),
].sort((first, second) => second.date.localeCompare(first.date) || first.id.localeCompare(second.id))

if (new Set(works.map(w => w.id)).size !== works.length) throw new Error("作品IDが重複しています")

export const visibleSections = sections.filter(
  (section) => section.id === 'about' || works.some((work) => work.category === section.id),
)

export function media(src: string) {
  return /^https?:\/\//i.test(src) ? src : import.meta.env.BASE_URL + src
}
