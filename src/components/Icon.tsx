import type { IconName } from '../types'

const paths: Record<IconName, string> = {
  clipboard: 'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h6',
  checklist: 'M3 6l2 2 4-5M3 16l2 2 4-5M12 6h9M12 16h9',
  star: 'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  calendar: 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 15l3 3 6-5',
  unlock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0M12 15v2',
  search: 'M17 10A7 7 0 1 1 3 10a7 7 0 0 1 14 0M15 15l6 6',
  controls: 'M3 7h7m4 0h7M3 17h12m4 0h2M10 5h4v4h-4zM15 15h4v4h-4z',
  phone: 'M6 2h12v20H6zM11 18h2',
  broadcast: 'M3 12q9-10 18 0M6 16q6-7 12 0M10 20q2-3 4 0',
  calculator: 'M5 2h14v20H5zM8 6h8M9 12h1m4 0h1M9 17h1m4 0h1',
  cube: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10',
  chart: 'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  games: 'M4 7h16l2 12-6-3H8l-6 3zM6 11h4m-2-2v4m8-2h1',
  skills: 'M3 21 14 10a5 5 0 0 1 6-6l-4 4 2 2 4-4a5 5 0 0 1-6 6L5 23z',
  folder: 'M3 6h7l2 2h9v12H3zM3 11h18',
  edit: 'M4 15 16 3l5 5L9 20l-6 1zM13 6l5 5',
  branch: 'M9 3h6v5H9zM12 8v4M5 16v-4h14v4M2 16h6v5H2zM16 16h6v5h-6z',
  debug: 'M4 4v16M9 5l11 7-11 7z',
  film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4',
  shield: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6zM8 12l3 3 5-6',
  spark: 'M12 1.5c1.4 6.2 4.3 9.1 10.5 10.5-6.2 1.4-9.1 4.3-10.5 10.5C10.6 16.3 7.7 13.4 1.5 12 7.7 10.6 10.6 7.7 12 1.5Z',
  apps: 'M3 5h18v12H3zM8 21h8m-4-4v4M8 9h2m4 0h2m-8 4h2m4 0h2',
  art: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.01',
  movies: 'M3 5h18v14H3zM10 9l5 3-5 3z',
  software: 'M3 5h18v12H3zM3 8h18M8 21h8m-4-4v4',
  works: 'M3 8h18v12H3zM8 8V5h8v3M3 13h18m-10 0v2h2v-2',
  about: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
  chevron: 'm9 6 6 6-6 6',
  play: 'm8 5 12 7-12 7z',
  close: 'm6 6 12 12M18 6 6 18',
}

export function FeatureIcon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>
}

export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill={name === 'spark' || name === 'play' ? 'currentColor' : 'none'}
    stroke={name === 'spark' || name === 'play' ? 'none' : 'currentColor'}
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
