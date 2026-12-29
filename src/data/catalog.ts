import type { Category, IconName, Work } from '../types'
import { apps } from './apps'
import { art } from './art'
import { movies } from './movies'
import { samples } from './samples'
import { software } from './software'
import { portfolioWorks } from './works'

interface Section {
  id: Category | 'skills' | 'about'
  name: string
  description: string
  icon: IconName
  layout?: 'masonry'
}

export const sections: Section[] = [
  { id: 'apps', name: 'アプリ', description: '日常を少し便利にするアプリ。', icon: 'apps' },
  { id: 'software', name: 'ソフトウェア', description: 'PCでの作業を支えるソフトウェア。', icon: 'software' },
  { id: 'games', name: 'ゲーム', description: '自作ゲームの特徴や遊び方をご紹介します。', icon: 'games' },
  { id: 'art', name: 'イラスト', description: '色や世界観を楽しむイラスト。', icon: 'art', layout: 'masonry' },
  { id: 'movies', name: '動画', description: '動きと音で表現する映像。', icon: 'movies' },
  { id: 'skills', name: 'スキル', description: 'AIを活用した個人制作で、できるようになったこと。', icon: 'skills' },
  { id: 'works', name: '実績', description: '個人開発で取り組んだ課題と、解決のための工夫。', icon: 'works' },
  { id: 'about', name: 'プロフィール', description: 'Playful Studioについて。', icon: 'about' },
]

declare const __PORTFOLIO__: Work[]

export const works: Work[] = [
  ...__PORTFOLIO__, ...apps, ...art, ...movies, ...software, ...portfolioWorks,
  ...(import.meta.env.VITE_INCLUDE_SAMPLES === 'true' ? samples : []),
].sort((first, second) => second.date.localeCompare(first.date) || first.id.localeCompare(second.id))

if (new Set(works.map(w => w.id)).size !== works.length) throw new Error("作品IDが重複しています")

export interface Story {
  id:string; page:'skills'|'works'; title:string; intro:string; action:string; result?:string
  tools:string; icon:string; links:string[]; period?:string
  classification?:'個人開発'|'業務改善'|'自動化'|'制作実績'|'受注実績'
  publication:'draft'|'published'
}
declare const __STORIES__: Story[]
export const stories: Story[] = typeof __STORIES__ === 'undefined' ? [] : __STORIES__
export const visibleSections = sections.filter(
  (section) => section.id === 'about' || section.id === 'games' || section.id === 'works' || stories.some(s=>s.page===section.id) || works.some((work) => work.category === section.id),
)

export function media(src: string) {
  return /^https?:\/\//i.test(src) ? src : import.meta.env.BASE_URL + src
}
