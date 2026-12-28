import type { IconName } from '../types'

const paths: Record<IconName, string> = {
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

export function Icon({ name }: { name: IconName }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
    fill={name === 'spark' || name === 'play' ? 'currentColor' : 'none'}
    stroke={name === 'spark' || name === 'play' ? 'none' : 'currentColor'}
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}
