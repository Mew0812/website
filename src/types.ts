export interface WorkImage {
  src: string
  alt: string
  width: number
  height: number
  fit?: 'cover' | 'contain'
  position?: string
  src2x?: string
  presentation?: 'icon'
}

export type WorkVideo = { kind: 'youtube'; id: string } | { kind: 'mp4'; src: string; poster?: string; portrait?: boolean }

type WorkLink = { label: string; url: string }
export type Access = { kind: 'showcase' }
  | { kind: 'free'; links: WorkLink[] }
  | { kind: 'paid'; price: string; links: WorkLink[] }

export interface WorkBase {
  access?: Access
  publication?: 'draft' | 'published'
  status?: '開発中' | '完成' | '更新継続中' | '公開終了'
  version?: string
  devices?: string
  tagline?: string
  history?: { date: string; text: string }[]
  id: string
  title: string
  date: string
  cover: WorkImage
  card?: Record<"main"|"panel"|"object"|"start"|"end"|"copy",string> & {small?:string; mainWidth?:number}
  summary?: string
  description: string
  updatedAt?: string
  screenshots?: WorkImage[]
  purpose?: string
  featureIcons?: IconName[]
  features?: string[]
  highlights?: string
  tools?: string[]
  url?: string
  introVideo?: WorkVideo
  sample?: boolean
}

export interface AppWork extends WorkBase {
  category: 'apps'
}

export interface SoftwareWork extends WorkBase {
  category: 'software'
  theme?: 'lavender' | 'blue' | 'navy' | 'mint' | 'apricot'
}

export interface PortfolioWork extends WorkBase {
  category: 'works'
}

export interface ArtWork extends WorkBase {
  category: 'art'
  prompt?: string
}

export interface MovieWork extends WorkBase {
  category: 'movies'
  duration: string
  video: WorkVideo
}

export interface GameWork extends WorkBase { category: "games"; genre?: string; instructions?: string }

export type Work = GameWork | AppWork | ArtWork | MovieWork | SoftwareWork | PortfolioWork
export type Category = Work['category']
export type IconName = 'clipboard' | 'checklist' | 'star' | 'globe' | 'clock' | 'calendar' | 'unlock' | 'search' | 'controls' | 'phone' | 'broadcast' | 'calculator' | 'cube' | 'chart' | Category | 'skills' | 'about' | 'spark' | 'chevron' | 'play' | 'close' | 'folder' | 'edit' | 'branch' | 'debug' | 'film' | 'shield'
