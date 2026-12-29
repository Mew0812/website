import { StudioIcon } from '../components/Studio'

export function About() {
  return <article className="detail" data-theme="about">
    <div className="page-banner">
      <StudioIcon id="about" />
      <div><p className="eyebrow">プロフィール</p><h1>Playful Studio</h1><p>匿名クリエイター</p></div>
    </div>
    <p>AIを活用しながら、日常を便利にするアプリや、イラスト、映像作品を制作しています。楽しみながら新しいことに挑戦し、少しずつできることを増やしています。</p>
    <section className="detail-section">
      <h2>使用ツール</h2><ul className="pills">{['ChatGPT', 'Codex', 'React', 'TypeScript', 'FFmpeg'].map((tool) => <li key={tool}>{tool}</li>)}</ul>
    </section>
    <section className="detail-section">
      <h2>創作ジャンル</h2><ul className="pills">{['アプリ・Webサービス', 'イラスト・画像', '動画・映像'].map((genre) => <li key={genre}>{genre}</li>)}</ul>
    </section>
  </article>
}
