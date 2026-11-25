export interface WorkImage {
  src: string
  alt: string
  width: number
  height: number
}

export interface WorkBase {
  id: string
  title: string
  date: string
  cover: WorkImage
  description: string
  tools?: string[]
  sample?: boolean
}

export interface AppWork extends WorkBase {
  category: 'apps'
  screenshots?: WorkImage[]
  purpose?: string
  features?: string[]
  url?: string
}

export interface ArtWork extends WorkBase {
  category: 'art'
  prompt?: string
}

export interface MovieWork extends WorkBase {
  category: 'movies'
  duration: string
  purpose?: string
  video: { kind: 'youtube'; id: string } | { kind: 'mp4'; src: string }
}

export type Work = AppWork | ArtWork | MovieWork
export type Category = Work['category']
export type IconName = Category | 'about' | 'spark' | 'chevron' | 'play' | 'close'
