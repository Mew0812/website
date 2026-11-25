import type { Work, WorkImage } from '../types'

const image = (name: string, alt: string): WorkImage => ({
  src: 'media/samples/' + name + '.webp', alt, width: 724, height: 724,
})

const taskCover = image('apps', 'ブルーの画面にチェックリストを並べたアプリのコンセプト画像')
const planetCover = image('movies', '紫の星空に浮かぶ、輪のある桃色の惑星')

export const samples: Work[] = [
  {
    id: 'sample-tiny-tasks', category: 'apps', sample: true,
    title: 'Tiny Tasks', date: '2026-11-20', cover: taskCover,
    description: '日々の小さなタスクを整理する、ToDoアプリのコンセプト。',
    purpose: '今日やることをひと目で把握できる画面を試作する。',
    features: ['今日のタスクを一覧表示', '完了状態をチェックで表示'],
    tools: ['React', 'TypeScript', 'ChatGPT'],
    screenshots: [
      { src: 'media/samples/tasks-list.webp', alt: '今日のタスクを表示した試作画面', width: 960, height: 540 },
      { src: 'media/samples/tasks-done.webp', alt: '完了したタスクを表示した試作画面', width: 960, height: 540 },
    ],
  },
  {
    id: 'sample-flower-hill', category: 'art', sample: true,
    title: '花の丘の小さな家', date: '2026-11-17',
    cover: image('art', 'ピンクの花が咲く丘に立つ小さな家'),
    description: '花に包まれた丘の夕暮れを描いたデジタルイラスト。',
    tools: ['ChatGPT Image Generation'],
    prompt: 'Painterly digital illustration of a little pink cottage on a hill surrounded by soft pink flowers and a dusky blue sky, Japanese editorial style.',
  },
  {
    id: 'sample-orbit', category: 'movies', sample: true,
    title: 'Orbit', date: '2026-11-14', cover: planetCover, duration: '0:04',
    description: '輪のある惑星にゆっくりと近づく短い映像。',
    purpose: '静止画にカメラの動きを加え、短い映像にする。',
    tools: ['ChatGPT Image Generation', 'FFmpeg'],
    video: { kind: 'mp4', src: 'media/samples/orbit.mp4' },
  },
  {
    id: 'sample-youtube', category: 'movies', sample: true,
    title: 'Big Buck Bunny', date: '2026-11-10', duration: '10:35',
    cover: { src: 'media/samples/youtube.webp', alt: 'サンプル動画の再生画面を示すイメージ', width: 960, height: 540 },
    description: 'YouTube 埋め込み確認用の外部作品。Blender Foundation の公開短編アニメーション。',
    purpose: '外部動画の埋め込み再生を確認する。',
    tools: ['Blender'],
    video: { kind: 'youtube', id: 'aqz-KE-bpKQ' },
  },
]
