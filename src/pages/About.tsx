import { media } from '../data/catalog'

export function About() {
  return <article className="detail profile" data-theme="about">
    <header className="page-banner">
      <img className="studio-icon" src={media("media/studio/about.webp")} alt="" width="280" height="280" />
      <div className="profile-lead"><h1>プロフィール</h1><div id="profile-basic" /></div>
    </header>
    <div id="profile-groups" />
  </article>
}
