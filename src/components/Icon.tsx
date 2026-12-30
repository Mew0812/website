import type { IconName } from '../types'

const paths: Record<IconName, string> = {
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

const featurePaths: Partial<Record<IconName,string>> = {
  play:'M4 3h24a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3M13 10l9 6-9 5z',
  folder:'M2 24V6h10l4 4h12v4H6z M2 26l4-12h25l-4 12z',
  edit:'M16 4H4v24h24V16H16z M12 21l1-6L25 3l5 5-12 12z',
  branch:'M16 1l7 6-7 6-7-6z M16 13v4M7 22v-5h18v5M2 22h10v8H2z M20 22h10v8H20z',
  debug:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M19 19l11 11M10 7l7 5-7 5z',
  film:'M2 5h28v22H2z M2 11h28M7 5l3 6m6-6 3 6m5-6 3 6M13 15l7 4-7 4z',
  shield:'M16 2L3 7v7q0 11 13 16 13-5 13-16V7z M10 15l4 4 8-8',
}

export function FeatureIcon({ name }: { name: IconName }) {
  if (!featurePaths[name]) return <Icon name={name}/>
  return <svg viewBox="-1 -1 34 34" aria-hidden="true">
    <path d={featurePaths[name]} fill="var(--chip)" fillRule="evenodd" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
}

export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill={name === 'spark' || name === 'play' ? 'currentColor' : 'none'}
    stroke={name === 'spark' || name === 'play' ? 'none' : 'currentColor'}
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
